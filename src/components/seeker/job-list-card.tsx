'use client'

import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { ScoreRing } from '@/components/match/score-ring'
import { ScoreExplainer } from '@/components/match/score-explainer'
import { WORK_TYPE_LABEL, formatShortDate } from '@/lib/utils'

export interface JobListItem {
  id: string
  title: string
  skills_required: string[] | null
  location: string | null
  work_type: string | null
  salary_min: number | null
  salary_max: number | null
  currency: string
  created_at: string
  deadline: string | null
  is_saved: boolean
  user_application: { match_score: number | null; status: string } | null
  company_profile: { company_name: string; logo_url: string | null; industry: string | null } | null
}

const statusLabel: Record<string, string> = {
  pending: 'Sökt', reviewed: 'Granskad', shortlisted: 'Shortlistad', accepted: 'Accepterad', rejected: 'Ej vidare',
}

function daysLeft(deadline: string): number {
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / 864e5)
}

// En rad i jobblistan. Ringen visas bara för AI-poängen, som finns när jobbet är sökt.
// Kompetensöverlappet skrivs som text, så att de två måtten aldrig ser likadana ut.
// Hela analysen av gapen finns på annonssidan.
export function JobListCard({
  job,
  seekerSkills,
  onToggleSave,
}: {
  job: JobListItem
  seekerSkills: string[] | null
  onToggleSave: (jobId: string, isSaved: boolean) => void
}) {
  const required = job.skills_required ?? []
  const lower = new Set((seekerSkills ?? []).map(s => s.toLowerCase()))
  const hasCv = lower.size > 0
  const matched = required.filter(s => lower.has(s.toLowerCase()))
  const missing = required.filter(s => !lower.has(s.toLowerCase()))
  const aiScore = job.user_application?.match_score ?? null
  const days = job.deadline ? daysLeft(job.deadline) : null
  const urgent = days !== null && days <= 3
  const initials = (job.company_profile?.company_name ?? '').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  const meta = [
    job.location,
    job.work_type ? (WORK_TYPE_LABEL[job.work_type] ?? job.work_type) : null,
    job.salary_min && job.salary_max
      ? `${job.salary_min.toLocaleString('sv-SE')}–${job.salary_max.toLocaleString('sv-SE')} kr/mån`
      : null,
  ].filter(Boolean).join(' · ')

  return (
    <li className="py-6">
      <div className="flex gap-4 sm:gap-5">
        {job.company_profile && (
          <Avatar className="hidden h-11 w-11 flex-shrink-0 rounded-lg sm:flex">
            <AvatarImage src={job.company_profile.logo_url ?? ''} className="object-contain" />
            <AvatarFallback className="rounded-lg bg-muted text-xs text-muted-foreground ring-1 ring-border">{initials}</AvatarFallback>
          </Avatar>
        )}

        <div className="min-w-0 flex-1">
          <Link href={`/seeker/jobs/${job.id}`} className="rounded hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <h2 className="text-lg font-medium leading-snug">{job.title}</h2>
          </Link>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {job.company_profile?.company_name ?? 'Okänt företag'}
            {job.company_profile?.industry && ` · ${job.company_profile.industry}`}
          </p>

          {(meta || days !== null) && (
            <p className="mt-2 text-sm text-muted-foreground">
              {meta}
              {days !== null && (
                <>
                  {meta && ' · '}
                  <span className={urgent ? 'font-medium text-destructive' : undefined}>
                    {days <= 0 ? 'Sista dagen idag' : `${days} ${days === 1 ? 'dag' : 'dagar'} kvar`}
                  </span>
                </>
              )}
            </p>
          )}

          {required.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Kompetenser i annonsen">
              {hasCv ? (
                <>
                  {matched.map(s => (
                    <li key={s} className="rounded-md bg-mint/10 px-2 py-0.5 text-xs font-medium text-mint-foreground">
                      {s}<span className="sr-only">, finns i din profil</span>
                    </li>
                  ))}
                  {missing.map(s => (
                    <li key={s} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">{s}</li>
                  ))}
                </>
              ) : (
                required.slice(0, 6).map(s => (
                  <li key={s} className="rounded-md bg-muted px-2 py-0.5 text-xs text-foreground/80">{s}</li>
                ))
              )}
            </ul>
          )}
          {hasCv && required.length > 0 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Du har {matched.length} av {required.length} kompetenser
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            {job.user_application ? (
              <span className="text-sm text-muted-foreground">
                {statusLabel[job.user_application.status] ?? 'Sökt'}
              </span>
            ) : (
              <Button size="sm" asChild>
                <Link href={`/seeker/jobs/${job.id}`}>Visa och ansök</Link>
              </Button>
            )}
            <button
              type="button"
              onClick={() => onToggleSave(job.id, job.is_saved)}
              aria-pressed={job.is_saved}
              className={`rounded text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                job.is_saved ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {job.is_saved ? 'Sparad' : 'Spara'}
            </button>
            <span className="text-xs text-muted-foreground sm:ml-auto">Publicerad {formatShortDate(job.created_at)}</span>
          </div>
        </div>

        {aiScore != null && (
          <div className="flex flex-shrink-0 flex-col items-center gap-1">
            <ScoreRing score={aiScore} size="md" label="AI-matchning" />
            <span className="text-xs text-muted-foreground">AI-poäng</span>
            <ScoreExplainer variant="seeker" className="mt-1" />
          </div>
        )}
      </div>
    </li>
  )
}
