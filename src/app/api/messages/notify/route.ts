import { NextResponse, after } from 'next/server'
import { z } from 'zod'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/rate-limit'
import { sendNewMessageEmail } from '@/lib/email'

const schema = z.object({ message_id: z.string().uuid() })

// Anropas av avsändaren efter att ett meddelande har sparats. Mottagaren får en notis i
// tjänsten och ett mejl. Har mottagaren redan olästa meddelanden från avsändaren i samma
// konversation har hen fått besked om dem, så då skickas inget nytt, för att inte fylla
// inkorgen när någon skriver flera meddelanden i rad.
export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Ogiltig indata' }, { status: 400 })

  if (!(await rateLimit(`message-notify:${user.id}`, 60))) {
    return NextResponse.json({ ok: true, notified: false })
  }

  // Notiser får bara skrivas av servern (0017), och mottagarens e-post finns bara i auth
  const admin = createAdminClient()
  const { data: message } = await admin
    .from('messages')
    .select('id, conversation_id, sender_id, created_at')
    .eq('id', parsed.data.message_id)
    .maybeSingle()
  // Bara avsändaren själv kan utlösa en notis om sitt meddelande
  if (!message || message.sender_id !== user.id) return NextResponse.json({ error: 'Hittades inte' }, { status: 404 })

  const { data: conversation } = await admin
    .from('conversations')
    .select('recruiter_id, seeker_id')
    .eq('id', message.conversation_id)
    .maybeSingle()
  if (!conversation) return NextResponse.json({ error: 'Hittades inte' }, { status: 404 })
  const recipientId = conversation.recruiter_id === user.id ? conversation.seeker_id : conversation.recruiter_id

  const { count: earlierUnread } = await admin
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .eq('conversation_id', message.conversation_id)
    .eq('sender_id', user.id)
    .is('read_at', null)
    .lt('created_at', message.created_at)
  if ((earlierUnread ?? 0) > 0) return NextResponse.json({ ok: true, notified: false })

  const { data: sender } = await admin.from('profiles').select('full_name, user_type').eq('id', user.id).maybeSingle()
  let senderName = sender?.full_name ?? 'Någon'
  if (sender?.user_type === 'recruiter') {
    const { data: company } = await admin.from('company_profiles').select('company_name').eq('recruiter_id', user.id).maybeSingle()
    if (company?.company_name) senderName = `${senderName}, ${company.company_name}`
  }

  await admin.from('notifications').insert({
    user_id: recipientId,
    type: 'message',
    title: 'Nytt meddelande',
    body: `${senderName} har skickat dig ett meddelande.`,
    href: '/messages',
  })

  after(async () => {
    try {
      const [{ data: auth }, { data: recipient }] = await Promise.all([
        admin.auth.admin.getUserById(recipientId),
        admin.from('profiles').select('full_name').eq('id', recipientId).maybeSingle(),
      ])
      if (!auth?.user?.email) return
      await sendNewMessageEmail({
        recipientEmail: auth.user.email,
        recipientName: recipient?.full_name ?? 'där',
        senderName,
      })
    } catch (err) {
      console.error('[messages/notify] email error:', err)
    }
  })

  return NextResponse.json({ ok: true, notified: true })
}
