import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import type { Metadata } from 'next'
import { ScoreExplainer } from '@/components/match/score-explainer'

export const metadata: Metadata = { title: 'Shortlist' }

export default async function ShortlistPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: shortlisted } = await supabase
    .from('shortlist')
    .select(`
      id, note, created_at,
      application:applications(
        id, status, match_score, ai_summary, skill_gaps,
        job:jobs(id, title),
        seeker:profiles(id, full_name, avatar_url, headline, location),
        cv:cv_profiles(skills, experience_years)
      )
    `)
    .eq('recruiter_id', user.id)
    .order('created_at', { ascending: false })

  type ShortlistApp = {
    id: string; status: string; match_score: number | null; ai_summary: string | null; skill_gaps: string[] | null
    job: { id: string; title: string } | null
    seeker: { id: string; full_name: string | null; avatar_url: string | null; headline: string | null; location: string | null } | null
    cv: { skills: string[] | null; experience_years: number | null } | null
  }

  // Grupperat per annons, i den ordning annonserna senast fick en shortlistad kandidat
  const groups = new Map<string, { job: { id: string; title: string } | null; items: { id: string; note: string | null; app: ShortlistApp }[] }>()
  for (const item of shortlisted ?? []) {
    const app = item.application as unknown as ShortlistApp | null
    if (!app?.seeker) continue
    const key = app.job?.id ?? 'okand'
    if (!groups.has(key)) groups.set(key, { job: app.job, items: [] })
    groups.get(key)!.items.push({ id: item.id, note: item.note, app })
  }
  const total = [...groups.values()].reduce((n, g) => n + g.items.length, 0)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Shortlist</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {total} {total === 1 ? 'kandidat' : 'kandidater'}
          {groups.size > 0 && ` i ${groups.size} ${groups.size === 1 ? 'annons' : 'annonser'}`}
        </p>
      </div>

      {total === 0 ? (
        <p className="border-y py-8 text-sm text-muted-foreground">
          Du har inte shortlistat någon än. Det gör du i kandidatlistan för varje annons.{' '}
          <Link href="/recruiter/jobs" className="font-medium text-foreground underline-offset-4 hover:underline">
            Gå till dina annonser
          </Link>
        </p>
      ) : (
        <div className="space-y-10">
          {[...groups.entries()].map(([key, group]) => (
            <section key={key} aria-labelledby={`job-${key}`}>
              <div className="flex items-baseline justify-between gap-4 border-b pb-2">
                <h2 id={`job-${key}`} className="text-base font-medium">
                  {group.job ? (
                    <Link href={`/recruiter/jobs/${group.job.id}/candidates`} className="rounded hover:underline focus-visible:outline-2">
                      {group.job.title}
                    </Link>
                  ) : 'Annons som inte finns kvar'}
                </h2>
                <span className="text-xs tabular-nums text-muted-foreground">{group.items.length} shortlistade</span>
              </div>
              <ul className="divide-y">
                {group.items.map(({ id, note, app }) => {
                  const seeker = app.seeker!
                  const initials = seeker.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? '?'
                  const firstName = seeker.full_name?.split(' ')[0]
                  const meta = [
                    seeker.location,
                    app.cv?.experience_years != null ? `${app.cv.experience_years} års erfarenhet` : null,
                  ].filter(Boolean).join(' · ')
                  return (
                    <li key={id} className="flex flex-col gap-4 py-6 sm:flex-row sm:gap-5">
                      <Avatar className="hidden h-10 w-10 flex-shrink-0 sm:flex">
                        <AvatarImage src={seeker.avatar_url ?? ''} />
                        <AvatarFallback className="bg-muted text-xs text-foreground ring-1 ring-border">{initials}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-medium">{seeker.full_name}</h3>
                        {seeker.headline && <p className="text-sm text-muted-foreground">{seeker.headline}</p>}
                        {meta && <p className="mt-1 text-xs text-muted-foreground">{meta}</p>}
                        {app.ai_summary && (
                          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{app.ai_summary}</p>
                        )}
                        {app.cv?.skills && app.cv.skills.length > 0 && (
                          <p className="mt-2 text-xs text-muted-foreground">{app.cv.skills.slice(0, 6).join(', ')}</p>
                        )}
                        {note && <p className="mt-2 text-sm"><span className="text-muted-foreground">Din anteckning:</span> {note}</p>}
                      </div>
                      <div className="flex flex-shrink-0 items-start gap-6 sm:flex-col sm:items-end sm:gap-3">
                        {app.match_score != null && (
                          <div className="sm:text-right">
                            <p className="text-2xl font-semibold tabular-nums text-primary">{app.match_score}</p>
                            <p className="text-xs text-muted-foreground">av 100 i matchning</p>
                            <ScoreExplainer variant="recruiter" className="mt-1" />
                          </div>
                        )}
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/messages?user=${seeker.id}`}>{firstName ? `Skriv till ${firstName}` : 'Skriv till kandidaten'}</Link>
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
