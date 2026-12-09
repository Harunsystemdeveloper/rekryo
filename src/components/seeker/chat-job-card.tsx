'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { matchLevel, matchLevelLabel } from '@/components/match/score-ring'
import type { JobCard } from '@/lib/job-search'

// Jobbkort i chatten: logotyp, titel, företag och ort, poäng och AI:ns motivering i en mening.
// Hela kortet är en länk till annonsen i Rekryo. Källan står i liten text, så att jobb från
// Arbetsförmedlingen alltid är märkta.
function CompanyMark({ name, logoUrl }: { name: string | null; logoUrl: string | null }) {
  const [failed, setFailed] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  // En bild som hann misslyckas innan sidan hydrerades utlöser aldrig onError
  useEffect(() => {
    const img = imgRef.current
    if (img && img.complete && img.naturalWidth === 0) setFailed(true)
  }, [])
  const initials = (name ?? '?').split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2)
  if (logoUrl && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        ref={imgRef}
        src={logoUrl}
        alt=""
        onError={() => setFailed(true)}
        className="h-10 w-10 flex-shrink-0 rounded-md bg-white object-contain p-1 ring-1 ring-border"
      />
    )
  }
  return (
    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground ring-1 ring-border" aria-hidden>
      {initials}
    </span>
  )
}

export function ChatJobCards({ jobs }: { jobs: JobCard[] }) {
  return (
    <ul className="mt-3 divide-y border-y" aria-label="Jobb som coachen hittade">
      {jobs.map(job => {
        const level = matchLevel(job.score)
        const meta = [job.company, job.location].filter(Boolean).join(' · ')
        return (
          <li key={job.id}>
            <Link
              href={job.href}
              className="-mx-2 flex gap-4 rounded-lg px-2 py-4 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <CompanyMark name={job.company} logoUrl={job.logoUrl} />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium leading-snug">{job.title}</p>
                {meta && <p className="mt-0.5 text-sm text-muted-foreground">{meta}</p>}
                {job.reason && <p className="mt-1.5 text-sm leading-relaxed">{job.reason}</p>}
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {job.source === 'af' ? 'Källa: Arbetsförmedlingen' : 'Annons i Rekryo'}
                </p>
              </div>
              <div className="flex-shrink-0 text-right">
                <p className="text-xl font-semibold tabular-nums text-primary" aria-label={`Poäng ${job.score} av 100`}>{job.score}</p>
                <p className="text-xs text-muted-foreground">{matchLevelLabel[level]}</p>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

// Korten följer med i historiken som text, så att coachen vet vilket jobb en följdfråga gäller
export function describeJobsForHistory(jobs: JobCard[]): string {
  return `[Jobb som visades som kort: ${jobs.map((j, i) => `${i + 1}. ${j.title}, ${j.company ?? 'okänt företag'} (id ${j.id}, poäng ${j.score})`).join('; ')}]`
}
