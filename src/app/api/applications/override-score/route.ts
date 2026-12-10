import { createClient, createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({
  application_id: z.string().uuid(),
  override_score: z.number().int().min(0).max(100),
  reason: z.string().min(10).max(500),
})

// AI Act Article 14: human oversight — recruiter can override AI score
export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('user_type')
    .eq('id', user.id)
    .single()

  if (profile?.user_type !== 'recruiter') {
    return NextResponse.json({ error: 'Endast rekryterare kan överskriva AI-poäng' }, { status: 403 })
  }

  const body = await request.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Ogiltig indata', details: parsed.error.flatten() }, { status: 400 })
  }

  // Verify recruiter owns the job this application belongs to
  const { data: application } = await supabase
    .from('applications')
    // '*' så att routen fungerar även innan ai_match_score (0032) finns
    .select('*, job:jobs(id, recruiter_id)')
    .eq('id', parsed.data.application_id)
    .single()

  if (!application) {
    return NextResponse.json({ error: 'Ansökan hittades inte' }, { status: 404 })
  }

  const job = Array.isArray(application.job) ? application.job[0] : application.job
  if (job?.recruiter_id !== user.id) {
    return NextResponse.json({ error: 'Åtkomst nekad' }, { status: 403 })
  }

  // Service role: sedan 0017 får inloggade användare inte ändra match_score direkt,
  // så den här routen (med motivering + logg) är den enda vägen att skriva över ett AI-poäng.
  const admin = createAdminClient()

  // AI-förordningen art. 12/14: överstyrningen loggas FÖRST, tillsammans med det ursprungliga
  // AI-poänget. Misslyckas loggningen ändras inget poäng — en överstyrning utan spår får inte ske.
  const { error: logError } = await admin.from('ai_decision_logs').insert({
    subject_user_id: application.seeker_id,
    triggered_by_user_id: user.id,
    decision_type: 'match_score',
    job_id: job?.id,
    application_id: parsed.data.application_id,
    score: parsed.data.override_score,
    decision_summary: `Manuell överstyring av rekryterare: ${parsed.data.reason}`,
    // Vid en andra justering är match_score redan rekryterarens, så AI:ns poäng tas från
    // ai_match_score (0032) i första hand
    decision_data: { original_ai_score: application.ai_match_score ?? application.match_score },
    model_id: 'human',
    was_reviewed_by_human: true,
    reviewed_by: user.id,
    reviewed_at: new Date().toISOString(),
    human_override_score: parsed.data.override_score,
    human_override_reason: parsed.data.reason,
  })

  if (logError) {
    console.error('[override-score] audit log failed:', logError.message)
    return NextResponse.json({ error: 'Kunde inte logga överstyrningen — poänget har inte ändrats' }, { status: 500 })
  }

  const { error: updateError } = await admin
    .from('applications')
    .update({
      match_score: parsed.data.override_score,
      // Sparar AI:ns poäng första gången en människa justerar den (0032)
      ai_match_score: application.ai_match_score ?? application.match_score,
      updated_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.application_id)

  if (updateError) {
    return NextResponse.json({ error: 'Kunde inte uppdatera poäng' }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    new_score: parsed.data.override_score,
  })
}
