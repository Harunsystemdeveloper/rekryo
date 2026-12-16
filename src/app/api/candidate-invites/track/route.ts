import { createClient, createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({
  conversation_id: z.string().uuid(),
  action: z.enum(['opened', 'responded']),
})

// Anropas av kandidaten själv när hen öppnar en inbjudan-konversation eller svarar på den.
// No-op om ingen invite finns för konversationen (vanliga konversationer utan inbjudan).
// Kandidaten har ingen läsrätt till candidate_invites (bara rekryteraren), så raden läses och
// uppdateras med service role, alltid begränsat till den inloggades egna inbjudningar och
// bara spårningsfälten.
export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Ogiltig indata' }, { status: 400 })

  const admin = createAdminClient()
  const { data: invite } = await admin
    .from('candidate_invites')
    .select('id, opened_at, responded_at')
    .eq('conversation_id', parsed.data.conversation_id)
    .eq('seeker_id', user.id)
    .maybeSingle()

  if (!invite) return NextResponse.json({ ok: true, tracked: false })

  const column = parsed.data.action === 'opened' ? 'opened_at' : 'responded_at'
  if (invite[column]) return NextResponse.json({ ok: true, tracked: false }) // redan satt — sätts bara första gången

  await admin.from('candidate_invites').update({ [column]: new Date().toISOString() }).eq('id', invite.id).eq('seeker_id', user.id)
  return NextResponse.json({ ok: true, tracked: true })
}
