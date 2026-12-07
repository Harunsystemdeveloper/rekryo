import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { WORK_TYPE_LABEL, formatShortDate } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Sparade jobb' }

export default async function SavedJobsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: saved } = await supabase
    .from('saved_jobs')
    .select('id, created_at, job:jobs(id, title, location, work_type, skills_required, status, recruiter_id)')
    .eq('seeker_id', user.id)
    .order('created_at', { ascending: false })

  // Fetch company profiles separately
  const recruiterIds = [...new Set(
    (saved ?? [])
      .map(s => (s.job as { recruiter_id?: string } | null)?.recruiter_id)
      .filter(Boolean) as string[]
  )]
  const { data: companyProfiles } = recruiterIds.length > 0
    ? await supabase.from('company_profiles').select('recruiter_id, company_name').in('recruiter_id', recruiterIds)
    : { data: [] }
  const companyMap = new Map((companyProfiles ?? []).map(c => [c.recruiter_id, c.company_name]))

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Sparade jobb</h1>
        <p className="mt-1 text-sm text-muted-foreground">{saved?.length ?? 0} sparade</p>
      </div>

      {!saved?.length ? (
        <p className="border-y py-8 text-sm text-muted-foreground">
          Du har inte sparat något jobb än. Spara ett jobb från listan så hamnar det här.{' '}
          <Link href="/seeker/jobs" className="font-medium text-foreground underline-offset-4 hover:underline">
            Se lediga jobb
          </Link>
        </p>
      ) : (
        <ul className="divide-y border-y">
          {saved.map((item) => {
            const job = item.job as unknown as {
              id: string; title: string; location: string | null
              work_type: string | null; skills_required: string[] | null; status: string; recruiter_id: string
            } | null
            if (!job) return null
            const companyName = companyMap.get(job.recruiter_id) ?? 'Okänt företag'
            const open = job.status === 'active'
            const meta = [job.location, job.work_type ? (WORK_TYPE_LABEL[job.work_type] ?? job.work_type) : null].filter(Boolean).join(' · ')
            return (
              <li key={item.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
                <div className="min-w-0 flex-1">
                  <Link href={`/seeker/jobs/${job.id}`} className="rounded hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                    <h2 className="text-base font-medium">{job.title}</h2>
                  </Link>
                  <p className="text-sm text-muted-foreground">{companyName}</p>
                  {meta && <p className="mt-1 text-xs text-muted-foreground">{meta}</p>}
                  {job.skills_required && job.skills_required.length > 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">{job.skills_required.slice(0, 4).join(', ')}</p>
                  )}
                  {!open && <p className="mt-2 text-xs text-muted-foreground">Annonsen är stängd</p>}
                </div>
                <div className="flex flex-shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
                  {open ? (
                    <Button size="sm" asChild>
                      <Link href={`/seeker/jobs/${job.id}`}>Ansök</Link>
                    </Button>
                  ) : (
                    <Link href={`/seeker/jobs/${job.id}`} className="text-sm font-medium underline-offset-4 hover:underline">
                      Visa annonsen
                    </Link>
                  )}
                  <p className="text-xs text-muted-foreground">Sparad {formatShortDate(item.created_at)}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
