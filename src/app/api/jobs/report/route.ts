import { NextResponse, after } from 'next/server'
import { z } from 'zod'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { alertReportedJob } from '@/lib/operator-alerts'

// Anmälan av en misstänkt annons. Går att göra utan konto, eftersom annonserna är publika.
// Anmälan sparas inte; den skickas som mejl till den som driver Rekryo, med en länk för att
// granska och stänga av rekryteraren.
const schema = z.object({
  job_id: z.string().uuid(),
  reason: z.string().trim().min(5, 'Beskriv kort vad som verkar fel').max(1000),
})

export async function POST(req: Request) {
  if (!(await rateLimit(`job-report:${clientIp(req)}`, 5, 60 * 60 * 1000))) {
    return NextResponse.json({ error: 'För många anmälningar. Försök igen om en timme.' }, { status: 429 })
  }
  const parsed = schema.safeParse(await req.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Ogiltig anmälan' }, { status: 400 })

  const { data: job } = await createAdminClient().from('jobs').select('id, title, recruiter_id').eq('id', parsed.data.job_id).maybeSingle()
  if (!job) return NextResponse.json({ error: 'Annonsen finns inte' }, { status: 404 })

  const { data: { user } } = await (await createClient()).auth.getUser()
  const reporter = user?.email ? `${user.email} (inloggad)` : 'en besökare utan konto'
  after(() => alertReportedJob(job, parsed.data.reason, reporter).catch(err => console.error('[jobs/report] alert failed:', err)))
  return NextResponse.json({ ok: true })
}
