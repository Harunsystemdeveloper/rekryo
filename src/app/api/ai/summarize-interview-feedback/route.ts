import { createClient } from '@/lib/supabase/server'
import { summarizeInterviewFeedback } from '@/lib/ai/claude'
import { NextResponse, after } from 'next/server'
import { logAiDecision } from '@/lib/ai/audit-log'
import { dbError } from '@/lib/api-errors'
import { z } from 'zod'
import { rateLimit } from '@/lib/rate-limit'

const schema = z.object({ application_id: z.string().uuid() })

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!(await rateLimit(`interview-feedback-summary:${user.id}`, 20))) {
    return NextResponse.json({ error: 'För många förfrågningar. Försök igen om en timme.' }, { status: 429 })
  }

  const body = await request.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Ogiltigt application_id' }, { status: 400 })

  const { data: scorecards, error } = await supabase
    .from('interview_scorecards')
    .select('stage, overall_rating, recommendation, ratings, notes, seeker_id')
    .eq('application_id', parsed.data.application_id)
    .eq('recruiter_id', user.id)
    .order('created_at', { ascending: true })

  if (error) return dbError('ai/summarize-interview-feedback', error, 500)
  if (!scorecards || scorecards.length === 0) {
    return NextResponse.json({ error: 'Inga scorecards att sammanfatta ännu' }, { status: 400 })
  }

  try {
    // Namnet skickas medvetet inte till modellen, av samma skäl som i matchningen: det kan
    // bära kön och etnicitet och påverka bedömningen (GDPR art. 5, AI-förordningen art. 10)
    const seekerId = scorecards[0].seeker_id as string
    const { usage, ...result } = await summarizeInterviewFeedback(
      'Kandidaten',
      scorecards.map(s => ({ stage: s.stage, overall_rating: s.overall_rating, recommendation: s.recommendation, ratings: s.ratings, notes: s.notes }))
    )
    // Sammanställningen är en AI-bedömning av kandidaten och loggas som de andra (art. 12)
    after(() => logAiDecision({
      triggeredByUserId: user.id,
      subjectUserId: seekerId,
      decisionType: 'candidate_summary',
      applicationId: parsed.data.application_id,
      decisionSummary: `Sammanställde intervjufeedback från ${scorecards.length} steg. Rekommendation: ${result.consensus ?? 'okänd'}.`,
      decisionData: { type: 'interview_feedback_summary', consensus: result.consensus },
      usage,
    }))
    return NextResponse.json(result)
  } catch (err) {
    console.error('Interview feedback summary error:', err)
    return NextResponse.json({ error: 'Sammanställning misslyckades' }, { status: 500 })
  }
}
