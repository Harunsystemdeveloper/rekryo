import { anonymizeSummary } from '@/lib/ai/anonymize'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { matchCandidates } from '@/lib/ai/claude'
import { logAiDecision } from '@/lib/ai/audit-log'
import { NextResponse, after } from 'next/server'
import { rateLimit } from '@/lib/rate-limit'

/**
 * Called automatically after a seeker uploads and analyzes their CV.
 * Finds the top active jobs that overlap with the seeker's skills,
 * runs AI match scoring, and stores results in applications (if applied)
 * or as pre-scored suggestions readable from cv_profiles.top_matches.
 */
export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Varje anrop kör upp till 10 parallella Claude-anrop — den dyraste routen per förfrågan.
  // Den triggas automatiskt efter en CV-analys, så några anrop i timmen räcker gott.
  if (!(await rateLimit(`auto-match:${user.id}`, 5))) {
    return NextResponse.json({ error: 'För många förfrågningar. Försök igen om en timme.' }, { status: 429 })
  }

  // Get seeker's cv profile
  const { data: cv } = await supabase
    .from('cv_profiles')
    .select('skills, experience_years, ai_summary')
    .eq('seeker_id', user.id)
    .single()

  if (!cv?.skills?.length) {
    return NextResponse.json({ ok: true, message: 'No skills to match against' })
  }
  const { data: owner } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle()

  // Find top active jobs with overlapping skills (max 10 to keep AI cost low)
  const { data: jobs } = await supabase
    .from('jobs')
    .select('id, title, description, skills_required, requirements')
    .eq('status', 'active')
    .overlaps('skills_required', cv.skills)
    .limit(10)

  if (!jobs?.length) {
    return NextResponse.json({ ok: true, matched: 0 })
  }

  try {
    // Run AI match for this candidate against found jobs
    const candidate = {
      id: user.id,
      full_name: null,
      cv_profile: {
        skills: cv.skills,
        experience_years: cv.experience_years,
        ai_summary: anonymizeSummary(cv.ai_summary, owner?.full_name),
      },
    }

    const results = await Promise.all(
      jobs.map(async (job) => {
        const result = await matchCandidates(
          {
            title: job.title,
            description: job.description,
            skills_required: job.skills_required ?? [],
            experience_level: null,
          },
          [candidate]
        )
        const match = result.matches?.[0]
        return match ? { job_id: job.id, score: match.score as number, summary: match.summary as string } : null
      })
    )

    const scored = results
      .filter((r): r is { job_id: string; score: number; summary: string } => r !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)

    // Store top matches in cv_profiles as JSON for fast dashboard reads (service role sedan 0021)
    await createAdminClient()
      .from('cv_profiles')
      .update({ top_matches: scored } as Record<string, unknown>)
      .eq('seeker_id', user.id)

    // AI-förordningen art. 12: varje AI-bedömning av en person loggas, även förslagen
    // som visas för jobbsökaren själv
    after(() => Promise.all(scored.map(s => logAiDecision({
      subjectUserId: user.id,
      triggeredByUserId: user.id,
      decisionType: 'auto_match',
      jobId: s.job_id,
      score: s.score,
      decisionSummary: s.summary,
      inputSkills: cv.skills ?? [],
    }))))

    return NextResponse.json({ ok: true, matched: scored.length, top: scored })
  } catch (err) {
    console.error('Auto-match error:', err)
    return NextResponse.json({ ok: false, error: 'Match failed' }, { status: 500 })
  }
}
