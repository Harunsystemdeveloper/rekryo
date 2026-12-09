import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { MAX_ALERTS_PER_SEEKER } from '@/lib/job-alerts'

// Kandidatens egna jobbevakningar. Allt går via den inloggades klient, så RLS och
// kolumnrättigheterna i 0026 gäller: bara egna rader och bara fälten kandidaten styr över.
const text = (max: number) => z.string().trim().max(max).transform(v => v || null).nullable().optional()
const createSchema = z.object({ weekday: z.number().int().min(1).max(7), query: text(100), location: text(60) })
const updateSchema = z.object({ id: z.string().uuid(), active: z.boolean().optional(), weekday: z.number().int().min(1).max(7).optional() })
const deleteSchema = z.object({ id: z.string().uuid() })

async function seeker() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  const { data: profile } = await supabase.from('profiles').select('user_type').eq('id', user.id).single()
  if (profile?.user_type !== 'job_seeker') return { supabase, user: null, error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  return { supabase, user, error: null }
}

export async function GET() {
  const { supabase, user, error } = await seeker()
  if (!user) return error
  const { data } = await supabase
    .from('job_alerts')
    .select('id, weekday, query, location, active, last_sent_at, created_at')
    .eq('seeker_id', user.id)
    .order('created_at')
  return NextResponse.json({ alerts: data ?? [] })
}

export async function POST(req: Request) {
  const { supabase, user, error } = await seeker()
  if (!user) return error
  const parsed = createSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Ogiltig bevakning' }, { status: 400 })

  const { count } = await supabase.from('job_alerts').select('id', { count: 'exact', head: true }).eq('seeker_id', user.id)
  if ((count ?? 0) >= MAX_ALERTS_PER_SEEKER) {
    return NextResponse.json({ error: `Du kan ha högst ${MAX_ALERTS_PER_SEEKER} bevakningar. Ta bort en på sidan Jobbpreferenser först.` }, { status: 400 })
  }

  const { data, error: insertError } = await supabase
    .from('job_alerts')
    .insert({ seeker_id: user.id, weekday: parsed.data.weekday, query: parsed.data.query ?? null, location: parsed.data.location ?? null, active: true })
    .select('id, weekday, query, location, active, last_sent_at, created_at')
    .single()
  if (insertError) {
    console.error('[job-alerts] create failed:', insertError.message)
    return NextResponse.json({ error: 'Bevakningen kunde inte sparas just nu' }, { status: 500 })
  }
  return NextResponse.json({ alert: data })
}

export async function PATCH(req: Request) {
  const { supabase, user, error } = await seeker()
  if (!user) return error
  const parsed = updateSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Ogiltig ändring' }, { status: 400 })
  const { id, ...changes } = parsed.data
  const { error: updateError } = await supabase.from('job_alerts').update(changes).eq('id', id).eq('seeker_id', user.id)
  if (updateError) return NextResponse.json({ error: 'Ändringen kunde inte sparas' }, { status: 500 })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: Request) {
  const { supabase, user, error } = await seeker()
  if (!user) return error
  const parsed = deleteSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Ogiltig bevakning' }, { status: 400 })
  const { error: deleteError } = await supabase.from('job_alerts').delete().eq('id', parsed.data.id).eq('seeker_id', user.id)
  if (deleteError) return NextResponse.json({ error: 'Bevakningen kunde inte tas bort' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
