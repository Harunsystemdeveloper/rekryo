import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import type { Metadata } from 'next'
import { WORK_TYPE_LABEL, formatShortDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Mina annonser' }

const statusLabels = { active: 'Aktiv', paused: 'Pausad', closed: 'Stängd' }

// Siffrorna står i egna högerställda kolumner på stora skärmar, så att listan går att
// skumma uppifrån och ner. På mobil samlas de på en rad under titeln.
const COLS = 'lg:grid-cols-[minmax(0,1fr)_7rem_6rem_6rem_auto]'

export default async function RecruiterJobsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: jobs } = await supabase
    .from('jobs')
    .select('*, application_count:applications(count)')
    .eq('recruiter_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Mina annonser</h1>
          <p className="mt-1 text-sm text-muted-foreground">{jobs?.length ?? 0} {jobs?.length === 1 ? 'annons' : 'annonser'}</p>
        </div>
        <Button asChild>
          <Link href="/recruiter/jobs/new">Ny annons</Link>
        </Button>
      </div>

      {!jobs?.length ? (
        <p className="border-y py-8 text-sm text-muted-foreground">
          Du har inga annonser än.{' '}
          <Link href="/recruiter/jobs/new" className="font-medium text-foreground underline-offset-4 hover:underline">
            Skapa en annons
          </Link>
        </p>
      ) : (
        <div>
          <div className={`hidden gap-6 border-b pb-2 text-xs text-muted-foreground lg:grid ${COLS}`} aria-hidden>
            <span>Annons</span>
            <span className="text-right">Ansökningar</span>
            <span className="text-right">Visningar</span>
            <span className="text-right">Sista dag</span>
            <span className="w-[17rem]" />
          </div>
          <ul className="divide-y border-b lg:border-t-0 border-t">
            {jobs.map(job => {
              const appCount = Array.isArray(job.application_count) ? job.application_count[0]?.count ?? 0 : 0
              const views = job.views ?? 0
              const status = job.status as keyof typeof statusLabels
              const meta = [job.location, job.work_type ? (WORK_TYPE_LABEL[job.work_type] ?? job.work_type) : null].filter(Boolean)
              const deadline = job.deadline ? formatShortDate(job.deadline) : '–'
              return (
                <li key={job.id} className={`grid gap-3 py-5 lg:items-center lg:gap-6 ${COLS}`}>
                  <div className="min-w-0">
                    <Link href={`/recruiter/jobs/${job.id}/candidates`} className="rounded hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                      <h2 className="text-base font-medium">{job.title}</h2>
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      <span className={status === 'active' ? 'text-foreground' : undefined}>{statusLabels[status] ?? job.status}</span>
                      {meta.length > 0 && ` · ${meta.join(' · ')}`}
                    </p>
                    {job.skills_required && job.skills_required.length > 0 && (
                      <p className="mt-1 truncate text-xs text-muted-foreground">{job.skills_required.slice(0, 5).join(', ')}</p>
                    )}
                    <p className="mt-2 text-xs tabular-nums text-muted-foreground lg:hidden">
                      {appCount} {appCount === 1 ? 'ansökan' : 'ansökningar'} · {views} {views === 1 ? 'visning' : 'visningar'}
                      {job.deadline && ` · Sista dag ${deadline}`}
                    </p>
                  </div>
                  <span className="hidden text-right text-sm tabular-nums lg:block">{appCount}</span>
                  <span className="hidden text-right text-sm tabular-nums text-muted-foreground lg:block">{views}</span>
                  <span className="hidden text-right text-sm tabular-nums text-muted-foreground lg:block">{deadline}</span>
                  <div className="flex items-center gap-5 lg:w-[17rem] lg:justify-end">
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/recruiter/jobs/${job.id}/candidates`}>Kandidater</Link>
                    </Button>
                    <Link href={`/jobs/${job.id}`} target="_blank" className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2">
                      Visa annons
                    </Link>
                    <Link href={`/recruiter/jobs/${job.id}/edit`} className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2">
                      Redigera
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
