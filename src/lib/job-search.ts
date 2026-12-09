import type { createAdminClient } from '@/lib/supabase/server'
import { searchAds, preRank, type ExternalJob } from '@/lib/jobtech'
import { matchExternalJobs } from '@/lib/ai/claude'
import { logAiDecision } from '@/lib/ai/audit-log'

// Gemensam jobbsökning för karriärcoachen och jobbevakningarna. Söker i Rekryos egna
// annonser och i Arbetsförmedlingens, förrangordnar gratis på kandidatens kompetenser och
// låter AI:n bedöma de bästa. Kandidatens namn skickas aldrig till modellen.

type Admin = ReturnType<typeof createAdminClient>

export interface JobCard {
  /** "r:<uuid>" för Rekryos annonser, "af:<id>" för Arbetsförmedlingens */
  id: string
  source: 'rekryo' | 'af'
  title: string
  company: string | null
  location: string | null
  logoUrl: string | null
  score: number
  reason: string
  matching: string[]
  missing: string[]
  /** Sidan i Rekryo som kortet öppnar */
  href: string
  publishedAt: string | null
}

export interface SearchFilters {
  query?: string
  location?: string
  /** Bevakningar: bara annonser publicerade efter denna tidpunkt (ISO) */
  publishedAfter?: string
  /** Annonser (kortens id) som inte ska komma tillbaka, t.ex. redan skickade */
  excludeIds?: string[]
}

interface Candidate {
  skills: string[]
  experience_years: number | null
  summary: string | null
  headline: string | null
}

export async function loadCandidate(admin: Admin, userId: string): Promise<Candidate> {
  const [{ data: cv }, { data: profile }] = await Promise.all([
    admin.from('cv_profiles').select('skills, experience_years, ai_summary').eq('seeker_id', userId).maybeSingle(),
    admin.from('profiles').select('headline').eq('id', userId).maybeSingle(),
  ])
  return {
    skills: cv?.skills ?? [],
    experience_years: cv?.experience_years ?? null,
    summary: cv?.ai_summary ?? null,
    headline: profile?.headline ?? null,
  }
}

interface Pooled {
  id: string
  source: 'rekryo' | 'af'
  title: string
  company: string | null
  location: string | null
  logoUrl: string | null
  description: string
  skills: string[]
  publishedAt: string | null
  overlap: number
}

function words(text: string): string[] {
  return text.toLowerCase().split(/[\s,;/]+/).filter(w => w.length > 2)
}

async function rekryoJobs(admin: Admin, candidate: Candidate, filters: SearchFilters): Promise<Pooled[]> {
  const now = new Date().toISOString()
  let query = admin
    .from('jobs')
    .select('id, title, description, skills_required, location, recruiter_id, created_at')
    .eq('status', 'active')
    .or(`deadline.is.null,deadline.gte.${now}`)
    .order('created_at', { ascending: false })
    .limit(60)
  if (filters.publishedAfter) query = query.gt('created_at', filters.publishedAfter)
  const { data: jobs } = await query
  if (!jobs?.length) return []

  const terms = filters.query ? words(filters.query) : []
  const place = filters.location?.toLowerCase().trim()
  const filtered = jobs.filter(j => {
    const text = `${j.title} ${j.description} ${(j.skills_required ?? []).join(' ')}`.toLowerCase()
    if (terms.length && !terms.some(t => text.includes(t))) return false
    if (place && !(j.location ?? '').toLowerCase().includes(place)) return false
    return true
  })

  const recruiterIds = [...new Set(filtered.map(j => j.recruiter_id))]
  const { data: companies } = recruiterIds.length
    ? await admin.from('company_profiles').select('recruiter_id, company_name, logo_url').in('recruiter_id', recruiterIds)
    : { data: [] }
  const byRecruiter = new Map((companies ?? []).map(c => [c.recruiter_id, c]))

  const skills = candidate.skills.map(s => s.toLowerCase())
  return filtered.map(j => {
    const required = (j.skills_required ?? []).map((s: string) => s.toLowerCase())
    const company = byRecruiter.get(j.recruiter_id)
    return {
      id: `r:${j.id}`,
      source: 'rekryo' as const,
      title: j.title,
      company: company?.company_name ?? null,
      location: j.location,
      logoUrl: company?.logo_url ?? null,
      description: j.description ?? '',
      skills: j.skills_required ?? [],
      publishedAt: j.created_at,
      overlap: required.filter((s: string) => skills.includes(s)).length * 2,
    }
  })
}

async function afJobs(candidate: Candidate, filters: SearchFilters): Promise<Pooled[]> {
  const base = filters.query?.trim() || candidate.headline?.trim() || candidate.skills.slice(0, 2).join(' ')
  const q = [base, filters.location?.trim()].filter(Boolean).join(' ').slice(0, 100)
  if (q.length < 2) return []
  try {
    const { jobs } = await searchAds({ q, limit: 50, publishedAfter: filters.publishedAfter })
    return preRank(jobs, candidate.skills).map((j: ExternalJob & { overlap: number }) => ({
      id: `af:${j.id}`,
      source: 'af' as const,
      title: j.title,
      company: j.employer,
      location: j.municipality,
      logoUrl: j.logoUrl,
      description: j.description,
      skills: j.skills,
      publishedAt: j.publishedAt,
      overlap: j.overlap,
    }))
  } catch (error) {
    // Arbetsförmedlingen nere ska inte stoppa sökningen i Rekryos egna annonser
    console.error('[job-search] af search failed:', error)
    return []
  }
}

/**
 * Söker, förrangordnar och bedömer. Returnerar högst `limit` kort, sorterade efter poäng.
 * `minScore` används av bevakningarna så att mejlet bara innehåller jobb som är värda att läsa.
 */
export async function findJobs(
  admin: Admin,
  userId: string,
  filters: SearchFilters,
  { limit = 5, minScore = 0, assess = 8 }: { limit?: number; minScore?: number; assess?: number } = {}
): Promise<{ cards: JobCard[]; candidateHasCv: boolean }> {
  const candidate = await loadCandidate(admin, userId)
  const exclude = new Set(filters.excludeIds ?? [])
  const [own, external] = await Promise.all([rekryoJobs(admin, candidate, filters), afJobs(candidate, filters)])

  // Ett par av Rekryos egna annonser får plats även om Arbetsförmedlingen har fler träffar
  const pool = [
    ...own.filter(j => !exclude.has(j.id)).sort((a, b) => b.overlap - a.overlap).slice(0, 3),
    ...external.filter(j => !exclude.has(j.id)),
  ]
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, assess)
  if (pool.length === 0) return { cards: [], candidateHasCv: candidate.skills.length > 0 }

  const { matches, usage } = await matchExternalJobs(
    { skills: candidate.skills, experience_years: candidate.experience_years, summary: candidate.summary },
    pool.map(j => ({ id: j.id, title: j.title, employer: j.company, description: j.description, skills: j.skills }))
  )
  const byId = new Map(matches.map(m => [m.job_id, m]))

  void logAiDecision({
    triggeredByUserId: userId,
    subjectUserId: userId,
    decisionType: 'match_score',
    decisionSummary: `Bedömde ${matches.length} annonser i jobbsök (förhandsbedömning, sparas inte på någon ansökan).`,
    decisionData: { source: 'job_search', filters: { query: filters.query, location: filters.location }, results: matches.map(m => ({ id: m.job_id, score: m.score })) },
    inputSkills: candidate.skills,
    modelId: 'claude-haiku-4-5-20251001',
    usage,
  })

  const cards = pool
    .filter(j => byId.has(j.id))
    .map(j => {
      const m = byId.get(j.id)!
      return {
        id: j.id,
        source: j.source,
        title: j.title,
        company: j.company,
        location: j.location,
        logoUrl: j.logoUrl,
        score: m.score,
        reason: m.verdict,
        matching: m.matching,
        missing: m.missing,
        href: j.source === 'rekryo' ? `/seeker/jobs/${j.id.slice(2)}` : `/seeker/jobs/af/${j.id.slice(3)}`,
        publishedAt: j.publishedAt,
      }
    })
    .filter(c => c.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)

  return { cards, candidateHasCv: candidate.skills.length > 0 }
}
