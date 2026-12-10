import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { WithdrawButton } from '@/components/seeker/withdraw-button'
import { RequestReviewButton } from '@/components/seeker/request-review-button'
import { ApplicationTimeline } from '@/components/seeker/application-timeline'
import { MIN_APPLICANTS_FOR_RANKING, percentileBucketLabel, computePercentile } from '@/lib/applications/ranking'
import { ScoreExplainer } from '@/components/match/score-explainer'
import type { Metadata } from 'next'
import { safeHttpUrl } from '@/lib/safe-url'
import { formatShortDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Mina ansökningar' }

// Status i klartext. Tidslinjen visar steget, texten säger vad det betyder för dig.
const statusConfig: Record<string, { label: string; description: string }> = {
  pending: { label: 'Inskickad', description: 'Ansökan är mottagen. Rekryteraren har inte granskat den än.' },
  reviewed: { label: 'Granskad', description: 'Rekryteraren har läst ansökan men inte bestämt nästa steg.' },
  shortlisted: { label: 'Shortlistad', description: 'Rekryteraren har valt ut dig inför nästa steg.' },
  accepted: { label: 'Accepterad', description: 'Rekryteraren har gått vidare med dig och hör av sig om nästa steg.' },
  rejected: { label: 'Ej vidare', description: 'Rekryteraren har valt att inte gå vidare med ansökan.' },
}

export default async function ApplicationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: applications } = await supabase
    .from('applications')
    .select('*, job:jobs(id, title, location, skills_required, recruiter_id)')
    .eq('seeker_id', user.id)
    .order('created_at', { ascending: false })

  // Fetch company profiles and recruiter profiles separately
  const recruiterIds = [...new Set(
    (applications ?? [])
      .map(a => (a.job as { recruiter_id?: string } | null)?.recruiter_id)
      .filter(Boolean) as string[]
  )]

  const [{ data: companyProfiles }, { data: recruiterProfiles }] = await Promise.all(
    recruiterIds.length > 0
      ? [
          supabase.from('company_profiles').select('recruiter_id, company_name, website').in('recruiter_id', recruiterIds),
          supabase.from('profiles').select('id, full_name').in('id', recruiterIds),
        ]
      : [{ data: [] }, { data: [] }]
  )

  const companyMap = new Map((companyProfiles ?? []).map(c => [c.recruiter_id, c]))
  const recruiterNameMap = new Map((recruiterProfiles ?? []).map(r => [r.id, r.full_name]))

  // Intervjuer -- egna, RLS tillåter det direkt.
  const applicationIds = (applications ?? []).map(a => a.id)
  const { data: interviews } = applicationIds.length > 0
    ? await supabase.from('interview_schedules').select('application_id').in('application_id', applicationIds)
    : { data: [] }
  const interviewedAppIds = new Set((interviews ?? []).map(i => i.application_id))

  // Ansökningar där kandidaten redan begärt mänsklig granskning (0030)
  const { data: reviewRequests } = applicationIds.length > 0
    ? await supabase.from('application_decision_log').select('application_id').eq('event_type', 'review_requested').in('application_id', applicationIds)
    : { data: [] }
  const reviewRequestedIds = new Set((reviewRequests ?? []).map(r => r.application_id))

  // Anonymiserad konkurrensbild: hur många har sökt samma jobb, och ungefär var man ligger.
  // Kräver att läsa ANDRA sökandes match_score -- vanlig RLS tillåter bara egna ansökningar,
  // så vi använder admin-klienten men returnerar ENDAST aggregerade siffror, aldrig
  // individuella poäng eller identiteter, till klienten.
  const jobIds = [...new Set((applications ?? []).map(a => a.job_id))]
  const admin = createAdminClient()
  const { data: allJobApplications } = jobIds.length > 0
    ? await admin.from('applications').select('id, job_id, match_score').in('job_id', jobIds)
    : { data: [] }

  const jobStats = new Map<string, { total: number; scores: { id: string; score: number }[] }>()
  for (const a of allJobApplications ?? []) {
    if (!jobStats.has(a.job_id)) jobStats.set(a.job_id, { total: 0, scores: [] })
    const s = jobStats.get(a.job_id)!
    s.total++
    if (typeof a.match_score === 'number') s.scores.push({ id: a.id, score: a.match_score })
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Mina ansökningar</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {applications?.length ?? 0} {applications?.length === 1 ? 'ansökan' : 'ansökningar'}
        </p>
      </div>

      {!applications?.length ? (
        <p className="border-y py-8 text-sm text-muted-foreground">
          Du har inte sökt något jobb än.{' '}
          <Link href="/seeker/jobs" className="font-medium text-foreground underline-offset-4 hover:underline">
            Se lediga jobb
          </Link>
        </p>
      ) : (
        <ul className="divide-y border-y">
          {applications.map(app => {
            const job = app.job as { id: string; title: string; location: string | null; recruiter_id: string } | null
            const company = job ? companyMap.get(job.recruiter_id) : null
            const companyName = company?.company_name ?? 'Okänt företag'
            const recruiterName = job ? recruiterNameMap.get(job.recruiter_id) : null
            const cfg = statusConfig[app.status] ?? statusConfig.pending
            const stats = job ? jobStats.get(job.id) : null
            const percentile = stats && app.match_score != null
              ? computePercentile(app.match_score, stats.scores.filter(s => s.id !== app.id).map(s => s.score))
              : null
            const websiteUrl = company?.website ? safeHttpUrl(company.website) : undefined
            const meta = [job?.location, `Sökt ${formatShortDate(app.created_at)}`].filter(Boolean).join(' · ')

            return (
              <li key={app.id} className="py-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:gap-8">
                  <div className="min-w-0 flex-1">
                    <Link href={`/seeker/jobs/${job?.id}`} className="rounded hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                      <h2 className="text-base font-medium">{job?.title ?? 'Okänt jobb'}</h2>
                    </Link>
                    <p className="text-sm text-muted-foreground">{companyName}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {meta}
                      {websiteUrl && (
                        <>
                          {' · '}
                          <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-foreground hover:underline">
                            Webbplats
                          </a>
                        </>
                      )}
                    </p>

                    <p className="mt-4 text-sm">
                      <span className="font-medium">{cfg.label}.</span>{' '}
                      <span className="text-muted-foreground">{cfg.description}</span>
                    </p>

                    {app.ai_summary && (
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{app.ai_summary}</p>
                    )}
                    {app.skill_gaps && app.skill_gaps.length > 0 && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        Saknas: {app.skill_gaps.slice(0, 3).join(', ')}
                      </p>
                    )}
                  </div>

                  {app.match_score != null && (
                    <div className="flex-shrink-0 sm:text-right">
                      <p className="text-2xl font-semibold tabular-nums text-primary">{app.match_score}</p>
                      <p className="text-xs text-muted-foreground">av 100 i matchning</p>
                      {app.ai_match_score != null && (
                        <p className="text-xs text-muted-foreground">Justerad av rekryteraren. AI:ns poäng: {app.ai_match_score}</p>
                      )}
                      <ScoreExplainer variant="seeker" className="mt-1" />
                    </div>
                  )}
                </div>

                <div className="mt-5 max-w-xl">
                  <ApplicationTimeline
                    status={app.status}
                    hasInterview={interviewedAppIds.has(app.id)}
                    decided={app.decided_at != null}
                  />
                </div>

                {/* Anonymiserad konkurrensbild */}
                {stats && stats.total >= MIN_APPLICANTS_FOR_RANKING && (
                  <p className="mt-4 text-xs text-muted-foreground">
                    {stats.total} sökande totalt
                    {percentile != null && (
                      <> · Din matchning ligger bland <span className="font-medium text-foreground">{percentileBucketLabel(percentile)}</span> av de sökande</>
                    )}
                  </p>
                )}

                {(job?.recruiter_id || app.match_score != null || app.status === 'pending' || app.status === 'reviewed') && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                    {job?.recruiter_id && (
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/messages?user=${job.recruiter_id}`}>
                          {recruiterName ? `Skriv till ${recruiterName.split(' ')[0]}` : 'Skriv till rekryteraren'}
                        </Link>
                      </Button>
                    )}
                    {/* Bara där en AI-poäng finns, för det är den som ska kunna granskas */}
                    {app.match_score != null && (
                      <RequestReviewButton applicationId={app.id} requested={reviewRequestedIds.has(app.id)} />
                    )}
                    {(app.status === 'pending' || app.status === 'reviewed') && (
                      <WithdrawButton applicationId={app.id} />
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
