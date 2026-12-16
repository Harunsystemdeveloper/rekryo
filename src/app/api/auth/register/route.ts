import { createClient } from '@supabase/supabase-js'
import { NextResponse, after } from 'next/server'
import { z } from 'zod'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { sendVerificationEmail } from '@/lib/email'
import { SITE_URL } from '@/lib/site'
import { alertNewRecruiter } from '@/lib/operator-alerts'

const schema = z.object({
  email: z.string().email('Ogiltig e-postadress'),
  password: z.string().min(8, 'Lösenord måste vara minst 8 tecken').max(72),
  user_type: z.enum(['job_seeker', 'recruiter']),
  full_name: z.string().max(200).optional(),
  // Bekräftelse av 16 års ålder och användarvillkoren, kontrolleras även här och inte bara i formuläret
  accept_terms: z.literal(true, 'Du behöver bekräfta att du är minst 16 år och godkänner användarvillkoren'),
})

const BASE_URL = SITE_URL

// Supabase nekar lösenord som finns i kända läckor (skyddet mot läckta lösenord). Att försöka
// igen hjälper inte, så användaren får veta varför.
const WEAK_PASSWORD = { error: 'Lösenordet finns i kända dataläckor eller är för lätt att gissa. Välj ett annat lösenord.' }
const isWeakPassword = (error: { code?: string } | null | undefined) => error?.code === 'weak_password'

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
  // 40 per timme: en grupp på 20–30 personer som registrerar sig från samma nätverk
  // (kontor, skola, mobilnät bakom samma adress) ska inte stoppas, med marginal för
  // felskrivningar. Varje konto måste ändå bekräftas via mejl innan det går att använda.
  if (!(await rateLimit(`register:${ip}`, 40, 60 * 60 * 1000))) {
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
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { user_type, full_name, terms_accepted_at },
    })
    // Kontot är bekräftat direkt i det här läget, så notisen om ny rekryterare skickas här
    if (created?.user && user_type === 'recruiter') after(() => alertNewRecruiter(created.user.id, email).catch(err => console.error('[register] operator alert failed:', err)))
    if (isWeakPassword(error)) return NextResponse.json(WEAK_PASSWORD, { status: 400 })
    if (error) {
      const exists = error.code === 'email_exists' || error.code === 'user_already_exists'
      return NextResponse.json({ error: exists ? 'Det finns redan ett konto med den adressen.' : 'Kunde inte skapa kontot.' }, { status: exists ? 409 : 500 })
    }
    return NextResponse.json({ verificationRequired: false })
  }

  // Kontot skapas overifierat. Tidigare bekräftades e-posten direkt, så vem som helst
  // kunde registrera sig med någon annans adress, t.ex. ett företags, och utge sig för att
  // vara den. Användaren kan logga in först efter att ha klickat på länken i mejlet.
  const signupLink = () => supabaseAdmin.auth.admin.generateLink({
    type: 'signup',
    email,
    password,
    options: { data: { user_type, full_name, terms_accepted_at } },
  })

  let { data, error } = await signupLink()

  if (error) {
    // Bekräftade konton får inget mejl. Svaret är detsamma, så att ingen kan ta reda på
    // vilka adresser som har konto.
    if (error.code === 'email_exists' || error.code === 'user_already_exists') return NextResponse.json(SENT)
    if (isWeakPassword(error)) return NextResponse.json(WEAK_PASSWORD, { status: 400 })
    console.error('[register] generateLink failed:', error.message)
    return NextResponse.json({ error: 'Kunde inte skapa kontot. Försök igen.' }, { status: 500 })
  }

  // Finns ett obekräftat konto med adressen (t.ex. om mejlet kom bort) ger Supabase en länk
  // till det befintliga kontot och uppdaterar metadata, men behåller lösenordet från första
  // försöket. Då skulle det nya lösenordet inte fungera efter bekräftelsen, och vem som helst
  // kunde registrera någon annans adress i förväg med ett eget lösenord. Ett befintligt konto
  // går inte att skilja säkert från ett nytt i svaret, så lösenord och roll sätts alltid för
  // obekräftade konton (ingen har kunnat logga in på dem), och en ny länk skapas: den förra
  // slutar gälla när lösenordet ändras.
  const existing = data.user
  if (existing && !existing.email_confirmed_at) {
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(existing.id, {
      password,
      user_metadata: { user_type, full_name, terms_accepted_at },
    })
    if (isWeakPassword(updateError)) return NextResponse.json(WEAK_PASSWORD, { status: 400 })
    if (updateError) {
      console.error('[register] update of unconfirmed account failed:', updateError.message)
      return NextResponse.json({ error: 'Kunde inte skapa kontot. Försök igen.' }, { status: 500 })
    }
    await supabaseAdmin.from('profiles').update({ user_type, full_name: full_name ?? null }).eq('id', existing.id)
    ;({ data, error } = await signupLink())
    if (error || !data) {
      console.error('[register] new link for unconfirmed account failed:', error?.message)
      return NextResponse.json({ error: 'Kunde inte skicka en ny länk. Försök igen.' }, { status: 500 })
    }
  }

  if (!data?.user || !data.properties) {
    return NextResponse.json({ error: 'Kunde inte skapa kontot. Försök igen.' }, { status: 500 })
  }

  // Rekryterare godkänns manuellt (sedan 2026-12-15). Kolumnen är false från början; den sätts
  // ändå uttryckligen, så att en registrering aldrig kan ärva ett tidigare godkännande.
  // Tills kontot är godkänt sparas annonser som pausade (0029) och talangpoolen är stängd (0028).
  await supabaseAdmin.from('profiles').update({ recruiter_verified: false }).eq('id', data.user.id)

  const link = `${BASE_URL}/api/auth/confirm?token_hash=${data.properties.hashed_token}&type=signup`
  const sent = await sendVerificationEmail({ email, link })

  if (!sent) {
    // Utan mejlet går kontot aldrig att aktivera — ta bort det så att användaren kan försöka igen
    await supabaseAdmin.auth.admin.deleteUser(data.user.id)
    return NextResponse.json({ error: 'Kunde inte skicka bekräftelsemejlet. Försök igen om en stund.' }, { status: 502 })
  }

  return NextResponse.json(SENT)
}
