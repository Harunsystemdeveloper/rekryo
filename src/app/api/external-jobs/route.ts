import { anonymizeSummary } from '@/lib/ai/anonymize'
import { NextResponse, after } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/rate-limit'
import { searchAds, preRank } from '@/lib/jobtech'
import { matchExternalJobs } from '@/lib/ai/claude'
import { logAiDecision } from '@/lib/ai/audit-log'

// Jobb från Arbetsförmedlingen, bedömda mot kandidatens profil. Två lägen:
// - utan score_ids: sök och förrangordna gratis (ingen AI)
// - med score_ids: låt AI:n bedöma upp till 10 av annonserna från samma sökning
// Annonstexten hämtas alltid om här på servern (cachad), så klienten kan aldrig skicka in
// egen text till modellen. Inget sparas i databasen utom AI-loggen.
const schema = z.object({
  q: z.string().trim().min(2).max(100),
  score_ids: z.array(z.string().trim().min(1).max(40)).min(1).max(10).optional(),
})

const SEARCH_LIMIT = 50

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('user_type').eq('id', user.id).single()
  if (profile?.user_type !== 'job_seeker') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Skriv minst två tecken att söka på.' }, { status: 400 })
  const { q, score_ids } = parsed.data

  const scoring = !!score_ids
  if (!(await rateLimit(scoring ? `external-jobs-score:${user.id}` : `external-jobs-search:${user.id}`, scoring ? 10 : 60))) {
    return NextResponse.json({
      error: scoring
        ? 'Du har bedömt många annonser den senaste timmen. Försök igen senare.'
        : 'För många sökningar. Försök igen om en stund.',
    }, { status: 429 })
  }

  const { data: cv } = await supabase
    .from('cv_profiles')
    .select('skills, experience_years, ai_summary')
    .eq('seeker_id', user.id)
    .maybeSingle()
  const skills: string[] = cv?.skills ?? []

  let search
  try {
    search = await searchAds({ q, limit: SEARCH_LIMIT })
  } catch (error) {
    console.error('[external-jobs] search failed:', error)
    return NextResponse.json({ error: 'Arbetsförmedlingens jobbsök svarar inte just nu. Försök igen om en stund.' }, { status: 502 })
  }

  if (!scoring) {
    return NextResponse.json({ total: search.total, jobs: preRank(search.jobs, skills) })
  }

  if (skills.length === 0) {
    return NextResponse.json({ error: 'Ladda upp ditt CV först, så finns det något att jämföra med.' }, { status: 400 })
  }

  const { data: owner } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
  const wanted = new Set(score_ids)
  const jobs = search.jobs.filter(j => wanted.has(j.id))
  if (jobs.length === 0) return NextResponse.json({ matches: [] })

  try {
    const { matches, usage } = await matchExternalJobs(
      { skills, experience_years: cv?.experience_years ?? null, summary: anonymizeSummary(cv?.ai_summary, owner?.full_name) },
      jobs
    )
    after(() => logAiDecision({
      triggeredByUserId: user.id,
      subjectUserId: user.id,
      decisionType: 'match_score',
      decisionSummary: `Bedömde ${matches.length} annonser från Arbetsförmedlingen mot kandidatens profil (förhandsbedömning, sparas inte).`,
      decisionData: {
        source: 'arbetsformedlingen',
        query: q,
        results: matches.map(m => ({ af_id: m.job_id, score: m.score })),
      },
      inputSkills: skills,
      modelId: 'claude-haiku-4-5-20251001',
      usage,
    }))
    return NextResponse.json({ matches })
  } catch (error) {
    console.error('[external-jobs] match failed:', error)
    return NextResponse.json({ error: 'Bedömningen misslyckades. Försök igen.' }, { status: 500 })
  }
}
