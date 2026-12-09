import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'

// Avsluta en bevakning utan inloggning, med token från mejlet. Bara POST: dels formuläret
// på /job-alerts/unsubscribe, dels one-click-avregistrering via List-Unsubscribe (RFC 8058).
// Ingen GET, så att mejlfilter som förhandsladdar länkar inte kan stänga av bevakningen.
const token = z.string().uuid()

export async function POST(req: Request) {
  const url = new URL(req.url)
  let value = url.searchParams.get('token')
  const isForm = (req.headers.get('content-type') ?? '').includes('application/x-www-form-urlencoded')
  if (isForm) {
    const form = await req.formData().catch(() => null)
    const fromForm = form?.get('token')
    if (typeof fromForm === 'string') value = fromForm
  }
  const parsed = token.safeParse(value)
  if (!parsed.success) return NextResponse.json({ error: 'Ogiltig länk' }, { status: 400 })

  await createAdminClient().from('job_alerts').update({ active: false }).eq('unsubscribe_token', parsed.data)

  // Formuläret får en sida tillbaka, one-click får bara ett tomt svar
  if (isForm && !url.searchParams.get('token')) {
    return NextResponse.redirect(new URL('/job-alerts/unsubscribe?done=1', req.url), { status: 303 })
  }
  return new NextResponse(null, { status: 200 })
}
