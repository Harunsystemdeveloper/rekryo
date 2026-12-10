import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { sendVerificationEmail } from '@/lib/email'
import { SITE_URL } from '@/lib/site'

const schema = z.object({
  email: z.string().email('Ogiltig e-postadress'),
  password: z.string().min(8, 'Lösenord måste vara minst 8 tecken').max(72),
  user_type: z.enum(['job_seeker', 'recruiter']),
  full_name: z.string().max(200).optional(),
  // Bekräftelse av 16 års ålder och användarvillkoren, kontrolleras även här och inte bara i formuläret
  accept_terms: z.literal(true, 'Du behöver bekräfta att du är minst 16 år och godkänner användarvillkoren'),
})

const BASE_URL = SITE_URL

// Samma svar oavsett om adressen redan har ett konto, så att routen inte kan användas
// för att ta reda på vilka e-postadresser som är registrerade.
const SENT = { message: 'Om adressen inte redan är registrerad har vi skickat en bekräftelselänk.' }

// Innan avsändardomänen är verifierad i Resend kan bekräftelsemejlet inte skickas.
// SKIP_EMAIL_VERIFICATION=true skapar då kontot redan bekräftat så att man kan logga in
// direkt. Det gäller även den driftsatta sidan, så att den kan testas före domänköpet.
// Flaggan måste tas bort när Resend är kopplat: utan verifiering kan vem som helst
// registrera sig med någon annans adress.
const SKIP_VERIFICATION = process.env.SKIP_EMAIL_VERIFICATION === 'true'

export async function POST(req: Request) {
  const ip = clientIp(req)
  if (!(await rateLimit(`register:${ip}`, 5, 60 * 60 * 1000))) {
    return NextResponse.json({ error: 'För många registreringsförsök. Försök igen om en timme.' }, { status: 429 })
  }

  const body = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Ogiltiga uppgifter' }, { status: 400 })
  }
  const { email, password, user_type, full_name } = parsed.data
  // När villkoren godkändes, så att det går att visa vilken version som gällde
  const terms_accepted_at = new Date().toISOString()

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  if (SKIP_VERIFICATION) {
    const { error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { user_type, full_name, terms_accepted_at },
    })
    if (error) {
      const exists = error.code === 'email_exists' || error.code === 'user_already_exists'
      return NextResponse.json({ error: exists ? 'Det finns redan ett konto med den adressen.' : 'Kunde inte skapa kontot.' }, { status: exists ? 409 : 500 })
    }
    return NextResponse.json({ verificationRequired: false })
  }

  // Kontot skapas overifierat. Tidigare bekräftades e-posten direkt, så vem som helst
  // kunde registrera sig med någon annans adress, t.ex. ett företags, och utge sig för att
  // vara den. Användaren kan logga in först efter att ha klickat på länken i mejlet.
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({
    type: 'signup',
    email,
    password,
    options: { data: { user_type, full_name, terms_accepted_at } },
  })

  if (error) {
    if (error.code === 'email_exists' || error.code === 'user_already_exists') {
      // Finns kontot men är obekräftat (t.ex. om länken gått ut) skickas en ny länk.
      // Bekräftade konton får inget mejl. Svaret är detsamma i båda fallen.
      const { data: existing } = await supabaseAdmin.auth.admin.generateLink({ type: 'magiclink', email })
      if (existing?.user && !existing.user.email_confirmed_at) {
        // Lösenordet och rollen kommer annars från den första registreringen. Då kunde vem
        // som helst registrera någon annans adress i förväg med ett eget lösenord, vänta tills
        // ägaren bekräftat via länken och sedan logga in på kontot. Ingen har kunnat logga in
        // på ett obekräftat konto, så det är ofarligt att skriva över uppgifterna här.
        const { error: resetError } = await supabaseAdmin.auth.admin.updateUserById(existing.user.id, {
          password,
          user_metadata: { user_type, full_name, terms_accepted_at },
        })
        if (resetError) {
          console.error('[register] reset of unconfirmed account failed:', resetError.message)
          return NextResponse.json(SENT)
        }
        await supabaseAdmin.from('profiles').update({ user_type, full_name: full_name ?? null }).eq('id', existing.user.id)
        await sendVerificationEmail({
          email,
          link: `${BASE_URL}/api/auth/confirm?token_hash=${existing.properties.hashed_token}&type=magiclink`,
        })
      }
      return NextResponse.json(SENT)
    }
    console.error('[register] generateLink failed:', error.message)
    return NextResponse.json({ error: 'Kunde inte skapa kontot. Försök igen.' }, { status: 500 })
  }

  const link = `${BASE_URL}/api/auth/confirm?token_hash=${data.properties.hashed_token}&type=signup`
  const sent = await sendVerificationEmail({ email, link })

  if (!sent) {
    // Utan mejlet går kontot aldrig att aktivera — ta bort det så att användaren kan försöka igen
    await supabaseAdmin.auth.admin.deleteUser(data.user.id)
    return NextResponse.json({ error: 'Kunde inte skicka bekräftelsemejlet. Försök igen om en stund.' }, { status: 502 })
  }

  return NextResponse.json(SENT)
}
