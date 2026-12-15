import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import { isValidReviewSignature } from '@/lib/admin-link'
import { sendRecruiterApprovedEmail } from '@/lib/email'

// Godkänn eller dra in en rekryterare från granskningssidan (/admin/rekryterare/[id]).
// Behörigheten är signaturen i länken från mejlet (src/lib/admin-link.ts), inte en inloggning.
const schema = z.object({
  id: z.string().uuid(),
  exp: z.string(),
  sig: z.string(),
  action: z.enum(['approve', 'revoke']),
})

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null)
  const parsed = schema.safeParse(Object.fromEntries(form ?? []))
  if (!parsed.success) return NextResponse.json({ error: 'Ogiltig begäran' }, { status: 400 })
  const { id, exp, sig, action } = parsed.data
  if (!isValidReviewSignature(id, exp, sig)) return NextResponse.json({ error: 'Länken är ogiltig eller har gått ut' }, { status: 403 })

  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('user_type, full_name, recruiter_verified').eq('id', id).maybeSingle()
  if (profile?.user_type !== 'recruiter') return NextResponse.json({ error: 'Ingen rekryterare med det id:t' }, { status: 404 })

  const now = new Date().toISOString()
  if (action === 'approve') {
    const { error } = await admin.from('profiles').update({ recruiter_verified: true, updated_at: now }).eq('id', id)
    if (error) return NextResponse.json({ error: 'Kunde inte godkänna' }, { status: 500 })
    // Annonser som sparats medan kontot väntade publiceras (0029 pausade dem)
    await admin.from('jobs').update({ status: 'active', updated_at: now }).eq('recruiter_id', id).eq('status', 'paused')
    if (!profile.recruiter_verified) {
      const { data: auth } = await admin.auth.admin.getUserById(id)
      if (auth.user?.email) await sendRecruiterApprovedEmail({ email: auth.user.email, name: profile.full_name ?? 'där' })
    }
  } else {
    const { error } = await admin.from('profiles').update({ recruiter_verified: false, updated_at: now }).eq('id', id)
    if (error) return NextResponse.json({ error: 'Kunde inte dra in godkännandet' }, { status: 500 })
    // Annonserna tas ner direkt, så att inga fler ansökningar kommer in
    await admin.from('jobs').update({ status: 'paused', updated_at: now }).eq('recruiter_id', id).eq('status', 'active')
  }

  const back = new URL(`/admin/rekryterare/${id}`, req.url)
  back.searchParams.set('exp', exp)
  back.searchParams.set('sig', sig)
  back.searchParams.set('klart', action)
  return NextResponse.redirect(back, { status: 303 })
}
