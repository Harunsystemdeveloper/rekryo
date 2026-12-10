import { anonymizeSummary } from '@/lib/ai/anonymize'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { matchCandidates } from '@/lib/ai/claude'
import { MODEL_IDS } from '@/lib/ai/client'
import { logAiDecision } from '@/lib/ai/audit-log'
import { preScoreCandidates, selectTopCandidates } from '@/lib/ai/skill-similarity'
import { contentHash } from '@/lib/ai/cache-keys'
import { NextResponse, after } from 'next/server'
import { z } from 'zod'
import { rateLimit } from '@/lib/rate-limit'

const schema = z.object({ job_id: z.string().uuid() })

// Matchningen i två steg:
// 1) Gratis förfiltrering på kompetensöverlapp (alla kandidater)
// 2) De AI_LIMIT med störst överlapp bedöms av Claude Sonnet, en kandidat per anrop.
//
// Tidigare bedömdes plats 1–8 av Sonnet och 9–28 av Haiku, flera kandidater i samma anrop.
// Biastestet 2026-12-10 visade att samma kandidat fick olika poäng beroende på modell
// (88 mot 80, och 88 mot 90). Poängen ska inte bero på vilken modell som råkade bedöma, och
// inte på vilka andra kandidater som stod i samma anrop, så nu bedöms alla likadant.
const AI_LIMIT = 28
// Antal samtidiga anrop, för att inte slå i leverantörens gränser
const CONCURRENCY = 7

function buildMatchInputHash(job: { title: string; description: string; skills_required: string[]; experience_level: string | null }, cv: { skills: string[] | null; experience_years: number | null; ai_summary: string | null } | null): string {
  return contentHash(
    job.title, job.description, job.skills_required?.join(','), job.experience_level,
    cv?.skills?.join(','), cv?.experience_years, cv?.ai_summary
  )
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!(await rateLimit(`match-candidates:${user.id}`, 10))) {
    return NextResponse.json({ error: 'För många förfrågningar. Försök igen om en timme.' }, { status: 429 })
  }

  const body = await request.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Ogiltigt job_id' }, { status: 400 })

  // Verify recruiter owns the job
  const { data: job } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', parsed.data.job_id)
    .eq('recruiter_id', user.id)
    .single()

  if (!job) return NextResponse.json({ error: 'Jobb hittades inte' }, { status: 404 })

  // Fetch only applicants who have actually applied for this specific job
  const { data: applications } = await supabase
    .from('applications')
    // '*' så att routen fungerar även innan ai_match_score (0032) finns
    .select('*')
    .eq('job_id', parsed.data.job_id)

  if (!applications || applications.length === 0) {
    return NextResponse.json({ matches: [], message: 'Inga ansökningar att matcha än.' })
  }

  // Fetch cv_profiles via admin to bypass RLS — recruiter can't read other users' cv_profiles
  const admin = createAdminClient()
  const seekerIds = applications.map(a => a.seeker_id)
  const { data: cvProfiles } = await admin
    .from('cv_profiles')
    .select('seeker_id, skills, experience_years, ai_summary')
    .in('seeker_id', seekerIds)
  // Namnen hämtas bara för att tvätta bort dem ur sammanfattningarna, de skickas aldrig till AI:n
  const { data: names } = await admin.from('profiles').select('id, full_name').in('id', seekerIds)
  const nameMap = new Map((names ?? []).map(n => [n.id, n.full_name as string | null]))
  const cvMap = new Map((cvProfiles ?? []).map(cv => [cv.seeker_id, { ...cv, ai_summary: anonymizeSummary(cv.ai_summary, nameMap.get(cv.seeker_id)) }]))

  const jobForHash = { title: job.title, description: job.description, skills_required: job.skills_required ?? [], experience_level: job.experience_level }

  // Build candidate list from actual applicants only
  const candidates = applications.map((app) => {
    const cvProfile = cvMap.get(app.seeker_id) ?? null
    return {
      applicationId: app.id,
      id: app.seeker_id,
      cv_profile: cvProfile,
      currentHash: buildMatchInputHash(jobForHash, cvProfile),
      prevApp: app,
    }
  })

  try {
    // Steg 1: gratis skill-overlap-filter
    const requiredSkills = job.skills_required ?? []
    const prescored = preScoreCandidates(requiredSkills, candidates)
    const aiEligible = selectTopCandidates(prescored, AI_LIMIT)
    // Justerade poäng (0032) skrivs inte heller över av förfiltreringen
    const belowThreshold = prescored.filter(c => !aiEligible.includes(c) && c.prevApp.ai_match_score == null)

    // Steg 7-cache: kandidater vars jobb+CV-underlag är oförändrat sedan förra matchningen
    // behöver inte skickas till Claude igen — vi återanvänder den sparade bedömningen.
    // Har en rekryterare justerat poängen (ai_match_score satt, 0032) behålls den: AI:n
    // ska inte tyst skriva över ett mänskligt beslut. Den räknas då som cachad.
    const keep = (c: typeof aiEligible[number]) =>
      (c.prevApp.match_input_hash === c.currentHash && c.prevApp.match_score != null) || c.prevApp.ai_match_score != null
    const splitByCache = (tier: typeof aiEligible) => ({
      cached: tier.filter(keep),
      fresh: tier.filter(c => !keep(c)),
    })
    const split = splitByCache(aiEligible)

    // En kandidat per anrop, högst CONCURRENCY åt gången. Varje bedömning får sin egen
    // token-usage, så kostnaden i loggen är exakt per kandidat.
    type Scored = { candidateId: string; hash: string; result: Awaited<ReturnType<typeof matchCandidates>> }
    const scored: Scored[] = []
    for (let i = 0; i < split.fresh.length; i += CONCURRENCY) {
      const batch = split.fresh.slice(i, i + CONCURRENCY)
      scored.push(...await Promise.all(batch.map(async c => ({
        candidateId: c.id,
        hash: c.currentHash,
        result: await matchCandidates(jobForHash, [{ id: c.id, cv_profile: c.cv_profile }]),
      }))))
    }

    const allMatches: Array<{
      candidate_id: string
      score: number
      summary: string
      matching_skills: string[]
      missing_skills: string[]
      category_scores?: Record<string, number>
      category_reasoning?: Record<string, string>
      top_positive_factors?: string[]
      top_gaps?: string[]
      _tier: 'ai' | 'cached' | 'prefiltered'
      _hash?: string
      _usage?: { input_tokens: number; output_tokens: number }
    }> = []

    for (const { candidateId, hash, result } of scored) {
      // .filter skyddar mot att modellen svarar med ett annat id än det som skickades
      for (const m of (result.matches ?? []).filter((m: Omit<(typeof allMatches)[number], '_tier'>) => m.candidate_id === candidateId)) {
        allMatches.push({ ...m, _tier: 'ai', _hash: hash, _usage: result.usage ?? undefined })
      }
    }

    // Cachade — återanvänd sparad bedömning, ingen ny AI-kostnad.
    for (const c of split.cached) {
      const breakdown = c.prevApp.match_breakdown as { category_scores?: Record<string, number>; category_reasoning?: Record<string, string>; top_positive_factors?: string[]; top_gaps?: string[] } | null
      allMatches.push({
        candidate_id: c.id,
        score: c.prevApp.match_score!,
        summary: c.prevApp.ai_summary ?? '',
        matching_skills: [],
        missing_skills: c.prevApp.skill_gaps ?? [],
        ...breakdown,
        _tier: 'cached',
        _hash: c.currentHash,
      })
    }

    // Under tröskeln — gratis pre-score, ingen AI alls.
    for (const c of belowThreshold) {
      allMatches.push({
        candidate_id: c.id,
        score: c.preScore,
        summary: 'Förfiltrerad: låg kompetensmatchning mot jobbkrav.',
        matching_skills: [],
        missing_skills: requiredSkills,
        _tier: 'prefiltered',
      })
    }

    // Uppdatera bara ansökningar som faktiskt fick en NY bedömning (spar DB-skrivningar för cache-träffar).
    // AI-fälten skrivs med service role: sedan 0017 får inloggade användare bara ändra status
    // direkt. Ägarskapet till jobbet är kontrollerat ovan, och .eq('job_id') håller skrivningen
    // inom just det jobbet även om modellen skulle returnera ett okänt candidate_id.
    const toWrite = allMatches.filter(m => m._tier !== 'cached')
    const updated = await Promise.all(toWrite.map(async match => {
      const breakdown = match.category_scores ? {
        category_scores: match.category_scores,
        category_reasoning: match.category_reasoning ?? {},
        top_positive_factors: match.top_positive_factors ?? [],
        top_gaps: match.top_gaps ?? [],
      } : null

      const { data: updatedApp } = await admin
        .from('applications')
        .update({
          match_score: match.score,
          match_breakdown: breakdown,
          ai_summary: match.summary,
          skill_gaps: match.missing_skills,
          match_input_hash: match._hash ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq('job_id', parsed.data.job_id)
        .eq('seeker_id', match.candidate_id)
        .select('id')
        .maybeSingle()

      return { match, breakdown, applicationId: updatedApp?.id }
    }))

    // AI-förordningen art. 12: även förfiltrerade kandidater har fått ett automatiserat
    // poäng som rekryteraren ser, så de loggas likadant (utan modell och utan kostnad).
    after(() => Promise.all(updated.map(({ match, breakdown, applicationId }) => logAiDecision({
      subjectUserId: match.candidate_id,
      triggeredByUserId: user.id,
      decisionType: 'match_score',
      jobId: parsed.data.job_id,
      applicationId,
      score: match.score,
      decisionSummary: match.summary,
      decisionData: { ...breakdown, tier: match._tier },
      outputSkillsMatched: match.matching_skills,
      outputSkillsMissing: match.missing_skills,
      modelId: match._tier === 'ai' ? MODEL_IDS.sonnet : 'skill-overlap-prefilter',
      usage: match._usage,
    }))))

    return NextResponse.json({
      matches: allMatches.map(({ _tier, _hash, _usage, ...m }) => m),
      cost_optimization: {
        sent_to_ai: split.fresh.length,
        cache_hits: split.cached.length,
        prefiltered_free: belowThreshold.length,
      },
    })
  } catch (error) {
    console.error('Match error:', error)
    return NextResponse.json({ error: 'Matchning misslyckades' }, { status: 500 })
  }
}
