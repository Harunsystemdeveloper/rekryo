import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Navbar } from '@/components/navbar'
import type { Metadata } from 'next'
import { safeHttpUrl } from '@/lib/safe-url'
import { WORK_TYPE_LABEL } from '@/lib/utils'
import { EXPERIENCE_ITEMS } from '@/components/recruiter/form-section'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('company_profiles').select('company_name').eq('id', id).single()
  return { title: data?.company_name ?? 'Företag' }
}

const SIZE_LABELS: Record<string, string> = {
  '1-10': '1–10 anställda',
  '11-50': '11–50 anställda',
  '51-200': '51–200 anställda',
  '201-500': '201–500 anställda',
  '500+': 'Fler än 500 anställda',
}

// Lönen skrivs med den enhet annonsen valde (currency innehåller lönemodellen, se job-form-client)
function formatSalary(min: number | null, max: number | null, currency: string | null): string | null {
  const model = currency ?? ''
  if (model === 'ök') return 'Lön enligt överenskommelse'
  if (!min && !max) return null
  const unit = model.startsWith('SEK/tim') ? 'kr/tim' : model.startsWith('SEK/år') ? 'kr/år' : 'kr/mån'
  const n = (v: number) => v.toLocaleString('sv-SE')
  if (min && max) return `${n(min)}–${n(max)} ${unit}`
  return min ? `Från ${n(min)} ${unit}` : `Upp till ${n(max!)} ${unit}`
}

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: company } = await supabase
    .from('company_profiles')
    .select('*, recruiter:profiles!company_profiles_recruiter_id_fkey(id, full_name, headline)')
    .eq('id', id)
    .single()

  if (!company) notFound()

  const { data: jobs } = await supabase
    .from('jobs')
    .select('id, title, location, work_type, salary_min, salary_max, currency, experience_level, created_at')
    .eq('recruiter_id', company.recruiter_id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  const initials = company.company_name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
  const brandColor: string | null = company.brand_color ?? null
  const testimonials: { name: string; role: string; quote: string }[] = company.testimonials ?? []

  const meta = [
    company.industry,
    company.location,
    company.size ? (SIZE_LABELS[company.size] ?? company.size) : null,
  ].filter(Boolean).join(' · ')
  const websiteUrl = company.website ? safeHttpUrl(company.website) : undefined

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      {company.cover_image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={company.cover_image_url} alt="" className="h-48 w-full object-cover sm:h-64" />
      )}

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        {/* Huvud: företagets färg syns i logotypens ram */}
        <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Avatar className="h-20 w-20 flex-shrink-0 rounded-xl border-2" style={brandColor ? { borderColor: brandColor } : undefined}>
            <AvatarImage src={company.logo_url ?? ''} className="object-contain" />
            <AvatarFallback
              className={`rounded-xl text-xl ${brandColor ? 'text-white' : 'bg-muted text-foreground'}`}
              style={brandColor ? { background: brandColor } : undefined}
            >
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="text-[2rem] font-medium leading-tight tracking-[-0.02em]">{company.company_name}</h1>
            {(meta || websiteUrl) && (
              <p className="mt-1.5 text-sm text-muted-foreground">
                {meta}
                {websiteUrl && (
                  <>
                    {meta && ' · '}
                    <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-foreground hover:underline">
                      {company.website!.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </a>
                  </>
                )}
              </p>
            )}
          </div>
        </header>

        {/* Öppna tjänster först, det är dem kandidaten kommer för */}
        <section className="mt-12" aria-labelledby="open-jobs">
          <div className="flex items-baseline justify-between gap-4 border-b pb-3">
            <h2 id="open-jobs" className="text-lg font-medium">Öppna tjänster</h2>
            <span className="text-sm tabular-nums text-muted-foreground">{jobs?.length ?? 0}</span>
          </div>
          {!jobs || jobs.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">{company.company_name} har inga öppna tjänster just nu.</p>
          ) : (
            <ul className="divide-y border-b">
              {jobs.map(job => {
                const jobMeta = [
                  job.location,
                  job.work_type ? (WORK_TYPE_LABEL[job.work_type] ?? job.work_type) : null,
                  job.experience_level ? ((EXPERIENCE_ITEMS as Record<string, string>)[job.experience_level] ?? job.experience_level) : null,
                  formatSalary(job.salary_min, job.salary_max, job.currency),
                ].filter(Boolean).join(' · ')
                return (
                  <li key={job.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <Link href={`/seeker/jobs/${job.id}`} className="rounded hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                        <h3 className="text-base font-medium">{job.title}</h3>
                      </Link>
                      {jobMeta && <p className="mt-1 text-sm text-muted-foreground">{jobMeta}</p>}
                    </div>
                    <Button
                      size="sm"
                      asChild
                      className="flex-shrink-0 self-start sm:self-auto"
                      style={brandColor ? { background: brandColor, borderColor: brandColor, color: '#fff' } : undefined}
                    >
                      <Link href={`/seeker/jobs/${job.id}`}>Visa annonsen</Link>
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {company.description && (
          <section className="mt-12" aria-labelledby="about-company">
            <h2 id="about-company" className="text-lg font-medium">Om {company.company_name}</h2>
            <p className="mt-3 max-w-2xl whitespace-pre-line leading-relaxed text-muted-foreground">{company.description}</p>
          </section>
        )}

        {testimonials.length > 0 && (
          <section className="mt-12" aria-labelledby="testimonials">
            <h2 id="testimonials" className="text-lg font-medium">Medarbetare om att jobba här</h2>
            <div className="mt-5 grid gap-8 sm:grid-cols-2">
              {testimonials.map((t, i) => (
                <figure key={i} className="border-l-2 pl-4" style={brandColor ? { borderColor: brandColor } : undefined}>
                  <blockquote className="leading-relaxed">{t.quote}</blockquote>
                  <figcaption className="mt-2 text-sm text-muted-foreground">{t.name}{t.role ? `, ${t.role}` : ''}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
