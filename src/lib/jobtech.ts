// Klient mot Arbetsförmedlingens JobSearch API (JobTech Dev). Öppet API utan nyckel,
// data under CC0. Anropen görs bara från servern och innehåller bara sökorden, aldrig
// uppgifter om användaren. Svaren cachas i 15 minuter så att samma sökning inte hämtas om
// när kandidaten bläddrar eller låter AI:n bedöma nästa omgång.

const BASE_URL = 'https://jobsearch.api.jobtechdev.se'
const AD_URL = 'https://arbetsformedlingen.se/platsbanken/annonser/'

export interface ExternalJob {
  id: string
  title: string
  employer: string | null
  municipality: string | null
  workingHours: string | null
  employmentType: string | null
  deadline: string | null
  publishedAt: string | null
  url: string
  description: string
  skills: string[]
  occupation: string | null
  logoUrl: string | null
}

type Label = { label?: string | null } | null | undefined

interface RawAd {
  id?: string | number
  headline?: string | null
  logo_url?: string | null
  webpage_url?: string | null
  application_deadline?: string | null
  publication_date?: string | null
  description?: { text?: string | null } | null
  employer?: { name?: string | null } | null
  workplace_address?: { municipality?: string | null } | null
  working_hours_type?: Label
  employment_type?: Label
  occupation?: Label
  must_have?: { skills?: Label[] } | null
  nice_to_have?: { skills?: Label[] } | null
}

function toJob(ad: RawAd): ExternalJob | null {
  if (!ad.id || !ad.headline) return null
  const id = String(ad.id)
  // Länka bara till Arbetsförmedlingens egna sidor, även om svaret skulle innehålla något annat
  const url = ad.webpage_url?.startsWith('https://arbetsformedlingen.se/') ? ad.webpage_url : `${AD_URL}${encodeURIComponent(id)}`
  const skills = [...(ad.must_have?.skills ?? []), ...(ad.nice_to_have?.skills ?? [])]
    .map(s => s?.label?.trim())
    .filter((s): s is string => !!s)
  return {
    id,
    title: ad.headline.trim(),
    employer: ad.employer?.name?.trim() || null,
    municipality: ad.workplace_address?.municipality?.trim() || null,
    workingHours: ad.working_hours_type?.label ?? null,
    employmentType: ad.employment_type?.label ?? null,
    deadline: ad.application_deadline ?? null,
    publishedAt: ad.publication_date ?? null,
    url,
    description: (ad.description?.text ?? '').trim().slice(0, 12000),
    skills: [...new Set(skills)],
    occupation: ad.occupation?.label ?? null,
    // Logotypen hämtas via vår egen server (/api/af-logo), så att besökarens IP-adress inte
    // går till Arbetsförmedlingen. Bara deras logotyp-API tas med.
    logoUrl: ad.logo_url?.startsWith('https://arbetsformedlingen.se/rest/employer-logo-api/')
      ? `/api/af-logo?src=${encodeURIComponent(ad.logo_url)}`
      : null,
  }
}

export async function searchAds({ q, limit = 50, offset = 0, publishedAfter }: { q: string; limit?: number; offset?: number; publishedAfter?: string }): Promise<{ total: number; jobs: ExternalJob[] }> {
  const params = new URLSearchParams({ q, limit: String(Math.min(100, limit)), offset: String(offset) })
  // Används av bevakningarna: bara annonser publicerade efter förra utskicket
  if (publishedAfter) params.set('published-after', publishedAfter.slice(0, 19))
  const res = await fetch(`${BASE_URL}/search?${params}`, {
    headers: { accept: 'application/json' },
    next: { revalidate: 900 },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`JobSearch svarade ${res.status}`)
  const data = await res.json() as { total?: { value?: number }; hits?: RawAd[] }
  const jobs = (data.hits ?? []).map(toJob).filter((j): j is ExternalJob => j !== null)
  return { total: data.total?.value ?? jobs.length, jobs }
}

// Gratis förrangordning innan AI:n: hur många av kandidatens kompetenser som står i
// annonsens titel, kompetenslista eller text. Titeln väger dubbelt.
export function preRank(jobs: ExternalJob[], candidateSkills: string[]): Array<ExternalJob & { overlap: number }> {
  const skills = candidateSkills.map(s => s.toLowerCase().trim()).filter(s => s.length > 1)
  return jobs
    .map(job => {
      const title = job.title.toLowerCase()
      const body = `${job.description} ${job.skills.join(' ')}`.toLowerCase()
      const overlap = skills.reduce((n, s) => n + (title.includes(s) ? 2 : body.includes(s) ? 1 : 0), 0)
      return { ...job, overlap }
    })
    .sort((a, b) => b.overlap - a.overlap)
}

// En enskild annons, för följdfrågor i chatten och den interna annonssidan
export async function getAd(id: string): Promise<ExternalJob | null> {
  if (!/^[A-Za-z0-9-]{1,40}$/.test(id)) return null
  const res = await fetch(`${BASE_URL}/ad/${encodeURIComponent(id)}`, {
    headers: { accept: 'application/json' },
    next: { revalidate: 900 },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) return null
  return toJob(await res.json() as RawAd)
}
