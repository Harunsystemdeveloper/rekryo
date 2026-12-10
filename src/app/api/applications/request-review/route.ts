import { createClient, createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { rateLimit } from '@/lib/rate-limit'

// Kandidaten begär att en människa går igenom AI-bedömningen av ansökan (GDPR art. 22,
// AI-förordningen art. 14 och 86). Begäran loggas i application_decision_log och
// rekryteraren får en notis. En begäran per ansökan, se unika indexet i 0030.

const schema = z.object({
  application_id: z.string().uuid(),
  note: z.string().trim().max(1000).optional(),
})

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!(await rateLimit(`request-review:${user.id}`, 20))) {
    return NextResponse.json({ error: 'För många förfrågningar. Försök igen om en stund.' }, { status: 429 })
  }

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Ogiltig förfrågan' }, { status: 400 })

  // RLS: kandidaten kan bara läsa sina egna ansökningar, så en annans id ger ingen rad
  const { data: app } = await supabase
    .from('applications')
    .select('id, job_id, seeker_id, status, match_score, job:jobs(title, recruiter_id)')
    .eq('id', parsed.data.application_id)
    .eq('seeker_id', user.id)
    .maybeSingle()

  const job = Array.isArray(app?.job) ? app.job[0] : app?.job
  if (!app || !job) return NextResponse.json({ error: 'Ansökan hittades inte' }, { status: 404 })

  const admin = createAdminClient()
  const { error } = await admin.from('application_decision_log').insert({
    application_id: app.id,
    job_id: app.job_id,
    seeker_id: user.id,
    actor_id: user.id,
    event_type: 'review_requested',
    to_status: app.status,
    match_score_at_time: app.match_score,
    note: parsed.data.note || null,
  })

  if (error) {
    // 23505: unika indexet, begäran är redan gjord
    if (error.code === '23505') return NextResponse.json({ error: 'Du har redan begärt granskning av den här ansökan.' }, { status: 409 })
    console.error('[request-review]', error)
    return NextResponse.json({ error: 'Kunde inte skicka begäran' }, { status: 500 })
  }

  const { title, recruiter_id } = job as { title: string; recruiter_id: string }
  await admin.from('notifications').insert({
    user_id: recruiter_id,
    type: 'review_requested',
    title: 'En kandidat begär mänsklig granskning',
    body: `En kandidat till "${title}" vill att du själv går igenom AI-bedömningen av ansökan.${parsed.data.note ? ` Kandidaten skriver: "${parsed.data.note}"` : ''}`,
    href: `/recruiter/jobs/${app.job_id}/candidates`,
  })

  return NextResponse.json({ ok: true })
}
