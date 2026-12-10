import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { findJobs } from '@/lib/job-search'
import { sendJobAlertEmail } from '@/lib/email'
import { todayWeekdayInSweden, WEEKDAY_LABELS } from '@/lib/job-alerts'
import { pruneRateLimits } from '@/lib/rate-limit'

// Körs en gång per dygn av Vercel Cron (vercel.json). Skickar bevakningar vars veckodag är
// idag, och tar igen sådana som inte hann köras (äldre än sex dagar). Skyddad med
// CRON_SECRET, som Vercel skickar i Authorization-headern.
export const maxDuration = 60

const MIN_SCORE = 60

// Utan e-postverifiering (SKIP_EMAIL_VERIFICATION) kan vem som helst registrera en annan
// persons adress. Då skickas bevakningsmejl bara till adresser som uttryckligen listats i
// ALERT_TEST_EMAILS, så att tjänsten aldrig mejlar någon som inte själv bekräftat adressen.
const VERIFICATION_OFF = process.env.SKIP_EMAIL_VERIFICATION === 'true'
const TEST_RECIPIENTS = new Set((process.env.ALERT_TEST_EMAILS ?? '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean))

function mayReceive(user: { email?: string | null; email_confirmed_at?: string | null } | null | undefined): user is { email: string } {
  if (!user?.email) return false
  if (VERIFICATION_OFF) return TEST_RECIPIENTS.has(user.email.toLowerCase())
  return !!user.email_confirmed_at
}
const TIME_BUDGET_MS = 50_000
const DAY = 24 * 60 * 60 * 1000

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const started = Date.now()
  const admin = createAdminClient()

  // Samma dagliga körning rensar gamla räknare för anropsbegränsning (IP-adresser och id)
  await pruneRateLimits()
  const today = todayWeekdayInSweden()

  const { data: alerts, error } = await admin
    .from('job_alerts')
    .select('id, seeker_id, weekday, query, location, last_checked_at, last_sent_at, sent_job_ids, unsubscribe_token, created_at')
    .eq('active', true)
    .or(`last_checked_at.is.null,last_checked_at.lt.${new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString()}`)
    .order('last_checked_at', { ascending: true, nullsFirst: true })
    .limit(200)
  if (error) {
    console.error('[cron/job-alerts] load failed:', error.message)
    return NextResponse.json({ error: 'Kunde inte läsa bevakningar' }, { status: 500 })
  }

  const due = (alerts ?? []).filter(a =>
    a.weekday === today || (a.last_checked_at && Date.now() - new Date(a.last_checked_at).getTime() > 6 * DAY)
  )

  let processed = 0
  let sent = 0
  for (const alert of due) {
    if (Date.now() - started > TIME_BUDGET_MS) break
    processed++
    try {
      const since = alert.last_sent_at ?? alert.last_checked_at ?? new Date(new Date(alert.created_at).getTime() - 7 * DAY).toISOString()
      const { cards } = await findJobs(admin, alert.seeker_id, {
        query: alert.query ?? undefined,
        location: alert.location ?? undefined,
        publishedAfter: since,
        excludeIds: alert.sent_job_ids ?? [],
      }, { limit: 5, minScore: MIN_SCORE })

      let didSend = false
      if (cards.length > 0) {
        const [{ data: authUser }, { data: profile }] = await Promise.all([
          admin.auth.admin.getUserById(alert.seeker_id),
          admin.from('profiles').select('full_name').eq('id', alert.seeker_id).maybeSingle(),
        ])
        const recipient = authUser?.user
        if (mayReceive(recipient)) {
          didSend = await sendJobAlertEmail({
            to: recipient.email,
            firstName: profile?.full_name?.split(' ')[0] ?? null,
            weekdayLabel: WEEKDAY_LABELS[alert.weekday],
            jobs: cards,
            unsubscribeToken: alert.unsubscribe_token,
          })
        }
      }

      const now = new Date().toISOString()
      await admin.from('job_alerts').update({
        last_checked_at: now,
        ...(didSend ? {
          last_sent_at: now,
          // Kom ihåg skickade jobb så att samma annons inte kommer igen, högst de 200 senaste
          sent_job_ids: [...(alert.sent_job_ids ?? []), ...cards.map(c => c.id)].slice(-200),
        } : {}),
      }).eq('id', alert.id)
      if (didSend) sent++
    } catch (err) {
      console.error('[cron/job-alerts] alert failed:', alert.id, err)
    }
  }

  // Städning: räknarrader för rate limiting äldre än två dygn behövs inte längre (0027)
  await admin.from('rate_limits').delete().lt('window_start', new Date(Date.now() - 2 * DAY).toISOString())

  return NextResponse.json({ due: due.length, processed, sent })
}
