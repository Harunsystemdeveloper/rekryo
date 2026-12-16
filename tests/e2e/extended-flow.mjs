// Kompletterande helflödestest mot en körande Rekryo (standard: https://rekryo.com).
//
// Täcker det som live-flow.mjs inte gör: talangpoolen och AI-utskick, meddelanden,
// kompetensgap och intervjufrågor, automatisk matchning, Arbetsförmedlingens jobb, sparade
// jobb, jobbevakning, rättvisedata, annonsredigering, indragning av godkännande, anteckningar,
// intervjuförslag och scorecards, överskriven poäng, rättviseanalys, anmälan, demot,
// borttaget CV och återkallat samtycke.
//
// Varje kontroll körs för sig och ett fel stoppar inte resten. Kontona skapas direkt som
// bekräftade (registreringen testas i live-flow.mjs) och raderas alltid efteråt.
// Gör riktiga AI-anrop (några kronor). Skickar mejl bara till Resends testadresser och till
// adressen för notiser (anmälan, ny rekryterare och ny annons).
//
// Kör:  node tests/e2e/extended-flow.mjs
//       BASE_URL=http://localhost:3000 node tests/e2e/extended-flow.mjs

import fs from 'node:fs'
import { createHmac } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const i = line.indexOf('=')
  if (i > 0 && !line.startsWith('#')) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^["']|["']$/g, '')
}

const BASE = process.env.BASE_URL ?? 'https://rekryo.com'
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const admin = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const REF = new URL(URL_).hostname.split('.')[0]
const RUN = Math.random().toString(36).slice(2, 8)
const PASSWORD = `E2x-${RUN}-Aa1!x9`

const u = {}
const created = []
const results = []
const notes = []

function ok(cond, msg) { if (!cond) throw new Error(msg) }
async function t(name, fn) {
  try {
    const detail = await fn()
    results.push({ name, ok: true })
    console.log(`  ✓ ${name}${detail ? ` (${detail})` : ''}`)
  } catch (e) {
    results.push({ name, ok: false, error: e.message })
    console.log(`  ✗ ${name}: ${e.message}`)
  }
}
function note(msg) { notes.push(msg); console.log(`  ! ${msg}`) }
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function call(key, method, path, body, extra = {}) {
  const isForm = body instanceof FormData || body instanceof URLSearchParams
  const res = await fetch(BASE + path, {
    method,
    redirect: 'manual',
    headers: { cookie: u[key]?.cookie ?? '', origin: BASE, ...(isForm || !body ? {} : { 'content-type': 'application/json' }), ...extra },
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* html */ }
  return { status: res.status, json, text, headers: res.headers }
}
const brief = r => `${r.status} ${r.text.slice(0, 160)}`

async function page(key, path) {
  const r = await call(key, 'GET', path)
  ok(r.status === 200, `${path} gav ${r.status}${r.headers.get('location') ? ' → ' + r.headers.get('location') : ''}`)
  ok(!/Något gick fel|Application error|Internal Server Error/i.test(r.text), `${path} visar ett felmeddelande`)
  return r.text
}

async function createUser(key, user_type, full_name) {
  const email = `delivered+rekryo-e2x-${RUN}-${key}@resend.dev`
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { user_type, full_name } })
  if (error) throw error
  created.push(data.user.id)
  const db = createClient(URL_, ANON, { auth: { persistSession: false } })
  const { data: s, error: e2 } = await db.auth.signInWithPassword({ email, password: PASSWORD })
  if (e2) throw e2
  const value = 'base64-' + Buffer.from(JSON.stringify(s.session)).toString('base64url')
  const name = `sb-${REF}-auth-token`
  const chunks = value.length <= 3180 ? [[name, value]] : value.match(/.{1,3180}/g).map((c, i) => [`${name}.${i}`, c])
  u[key] = { id: data.user.id, email, db, cookie: chunks.map(([n, v]) => `${n}=${v}`).join('; ') }
  const { error: e3 } = await db.from('profiles').update({ headline: user_type === 'recruiter' ? 'Rekryterare' : 'Frontendutvecklare', location: 'Göteborg', onboarding_complete: true }).eq('id', data.user.id)
  if (e3) throw e3
}

function reviewForm(recruiterId, action) {
  const exp = String(Date.now() + 60_000)
  const sig = createHmac('sha256', process.env.ADMIN_LINK_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY).update(`recruiter-review:${recruiterId}:${exp}`).digest('base64url')
  return new URLSearchParams({ id: recruiterId, exp, sig, action })
}

async function main() {
  console.log(`Kompletterande helflödestest mot ${BASE} (körning ${RUN})\n`)
  let jobId, appId, convId, scheduleId, alertId

  console.log('Konton')
  await t('jobbsökare och rekryterare skapade och inloggade', async () => {
    await createUser('seeker', 'job_seeker', 'Sölvi Testkandidat')
    await createUser('recruiter', 'recruiter', 'Ravo Testrekryterare')
    const { data } = await admin.from('profiles').select('id, user_type, recruiter_verified').in('id', [u.seeker.id, u.recruiter.id])
    ok(data.find(p => p.id === u.recruiter.id)?.user_type === 'recruiter', 'rekryteraren fick fel roll')
    ok(data.find(p => p.id === u.recruiter.id)?.recruiter_verified === false, 'ny rekryterare var godkänd från början')
  })
  if (!u.seeker || !u.recruiter) throw new Error('kontona kunde inte skapas')

  // CV-analysen testas i live-flow.mjs; här sätts ett analyserat CV direkt
  await admin.from('cv_profiles').upsert({
    seeker_id: u.seeker.id,
    cv_text: 'Frontendutvecklare med fem års erfarenhet av React, TypeScript och Next.js. Tillgänglighet (WCAG), Jest, Figma.',
    skills: ['React', 'TypeScript', 'Next.js', 'Tillgänglighet', 'Jest', 'Figma'],
    experience_years: 5,
    education: 'Kandidatexamen i datavetenskap',
    ai_summary: 'Erfaren frontendutvecklare med fokus på tillgängliga gränssnitt.',
    last_analyzed_at: new Date().toISOString(),
  }, { onConflict: 'seeker_id' })

  console.log('\nRekryterare: företag, annons och godkännande')
  await t('företagsprofil sparas', async () => {
    const { error } = await u.recruiter.db.from('company_profiles').upsert({ recruiter_id: u.recruiter.id, company_name: `Testbolaget ${RUN}` }, { onConflict: 'recruiter_id' })
    ok(!error, error?.message)
    await page('recruiter', '/recruiter/company')
  })
  await t('ej godkänd rekryterare: annonsen pausas och talangpoolen är stängd', async () => {
    const r = await call('recruiter', 'POST', '/api/jobs/create', {
      title: `Frontendutvecklare (test ${RUN})`,
      description: 'Vi söker en frontendutvecklare som vill bygga tillgängliga webbapplikationer i React och TypeScript. Testannons som raderas automatiskt.',
      requirements: 'Erfarenhet av React och TypeScript.',
      skills_required: ['React', 'TypeScript', 'Next.js', 'Tillgänglighet', 'GraphQL'],
      location: 'Göteborg', work_type: 'hybrid',
    })
    ok([200, 201].includes(r.status), `skapa annons: ${brief(r)}`)
    const { data } = await admin.from('jobs').select('id, status').eq('recruiter_id', u.recruiter.id).single()
    jobId = data.id
    ok(data.status === 'paused', `annonsen är ${data.status}`)
    const inv = await call('recruiter', 'POST', '/api/candidate-invites', { job_id: jobId, seeker_id: u.seeker.id })
    ok(inv.status === 403, `utskick från ej godkänd rekryterare gav ${inv.status}`)
  })
  await t('granskningssidan visar rekryteraren med giltig länk', async () => {
    const f = reviewForm(u.recruiter.id, 'approve')
    const html = await page(null, `/admin/rekryterare/${u.recruiter.id}?exp=${f.get('exp')}&sig=${f.get('sig')}`)
    ok(html.includes('Ravo Testrekryterare'), 'namnet syns inte på granskningssidan')
    const bad = await call(null, 'GET', `/admin/rekryterare/${u.recruiter.id}?exp=${f.get('exp')}&sig=fel`)
    ok(!bad.text.includes('Ravo Testrekryterare'), 'granskningssidan visar uppgifter med fel signatur')
  })
  await t('godkännande publicerar, indragning pausar, nytt godkännande publicerar igen', async () => {
    for (const [action, want] of [['approve', 'active'], ['revoke', 'paused'], ['approve', 'active']]) {
      const r = await fetch(`${BASE}/api/admin/recruiters`, { method: 'POST', redirect: 'manual', body: reviewForm(u.recruiter.id, action) })
      ok(r.status === 303, `${action}: ${r.status}`)
      const { data } = await admin.from('jobs').select('status').eq('id', jobId).single()
      ok(data.status === want, `efter ${action} är annonsen ${data.status}, väntat ${want}`)
    }
  })
  await t('annonsen kan redigeras', async () => {
    const r = await call('recruiter', 'POST', '/api/jobs/update', {
      job_id: jobId, title: `Frontendutvecklare, React (test ${RUN})`,
      description: 'Vi söker en frontendutvecklare som vill bygga tillgängliga webbapplikationer i React och TypeScript. Uppdaterad testannons.',
      skills_required: ['React', 'TypeScript', 'Next.js', 'Tillgänglighet', 'GraphQL'], status: 'active', location: 'Göteborg', work_type: 'hybrid',
    })
    ok(r.status === 200, `redigering: ${brief(r)}`)
    const { data } = await admin.from('jobs').select('title, status').eq('id', jobId).single()
    ok(data.title.includes('React') && data.status === 'active', `efter redigering: ${JSON.stringify(data)}`)
  })

  console.log('\nJobbsökare: jobb, AI-stöd och bevakning')
  await t('publik annonssida och visningsräknare', async () => {
    const html = await page(null, `/jobs/${jobId}`)
    // Knappen är en klientkomponent som strömmas in; kontrollera att den finns i sidans data
    ok(html.includes(jobId) && /\\"jobId\\":\\"/.test(html), 'knappen Anmäl annonsen saknas')
    const v = await call('seeker', 'POST', '/api/jobs/view', { job_id: jobId })
    ok(v.status === 200, `visning: ${brief(v)}`)
  })
  await t('spara och ta bort sparat jobb', async () => {
    const ins = await u.seeker.db.from('saved_jobs').insert({ seeker_id: u.seeker.id, job_id: jobId })
    ok(!ins.error, ins.error?.message)
    const html = await page('seeker', '/seeker/saved')
    if (!html.includes(`test ${RUN}`)) note('det sparade jobbet syns inte i serverrenderad HTML på /seeker/saved (kan laddas i webbläsaren)')
    const del = await u.seeker.db.from('saved_jobs').delete().eq('seeker_id', u.seeker.id).eq('job_id', jobId)
    ok(!del.error, del.error?.message)
  })
  await t('kompetensgap (AI)', async () => {
    const r = await call('seeker', 'POST', '/api/ai/skill-gaps', { job_id: jobId })
    ok(r.status === 200, brief(r))
    return `${JSON.stringify(r.json).length} tecken`
  })
  await t('intervjufrågor (AI)', async () => {
    const r = await call('seeker', 'POST', '/api/ai/interview-questions', { job_id: jobId })
    ok(r.status === 200, brief(r))
    const qs = r.json?.questions ?? r.json?.interview_questions ?? []
    return Array.isArray(qs) ? `${qs.length} frågor` : 'svar mottaget'
  })
  await t('automatisk matchning mot aktiva jobb (AI)', async () => {
    const r = await call('seeker', 'POST', '/api/ai/auto-match')
    ok(r.status === 200, brief(r))
  })
  await t('jobb från Arbetsförmedlingen', async () => {
    const r = await call('seeker', 'POST', '/api/external-jobs', { q: 'frontendutvecklare' })
    ok(r.status === 200, brief(r))
    const jobs = r.json?.jobs ?? r.json?.results ?? []
    ok(Array.isArray(jobs), 'svaret saknar en lista med jobb')
    if (!jobs.length) note('sökningen hos Arbetsförmedlingen gav inga jobb för "frontendutvecklare"')
    return `${jobs.length} jobb`
  })
  await t('jobbevakning: skapa, pausa och ta bort', async () => {
    const c = await call('seeker', 'POST', '/api/job-alerts', { weekday: 1, query: 'frontend', location: 'Göteborg' })
    ok([200, 201].includes(c.status), `skapa: ${brief(c)}`)
    alertId = c.json?.alert?.id ?? c.json?.id
    if (!alertId) { const { data } = await admin.from('job_alerts').select('id').eq('seeker_id', u.seeker.id).single(); alertId = data?.id }
    ok(alertId, 'bevakningens id saknas')
    const p = await call('seeker', 'PATCH', '/api/job-alerts', { id: alertId, active: false })
    ok(p.status === 200, `pausa: ${brief(p)}`)
    const d = await call('seeker', 'DELETE', '/api/job-alerts', { id: alertId })
    ok(d.status === 200, `ta bort: ${brief(d)}`)
    await page('seeker', '/seeker/preferences')
  })
  await t('frivilliga uppgifter för rättvisekontroll: spara och ta bort', async () => {
    const s = await call('seeker', 'POST', '/api/fairness/consent', { gender: 'annat', birth_year: 1995 })
    ok(s.status === 200, `spara: ${brief(s)}`)
    const d = await call('seeker', 'DELETE', '/api/fairness/consent')
    ok(d.status === 200, `ta bort: ${brief(d)}`)
  })

  console.log('\nTalangpoolen och meddelanden')
  await t('jobbsökaren slår på synligheten och syns för rekryteraren', async () => {
    const r = await call('seeker', 'PUT', '/api/talent-pool/visibility', { visible: true })
    ok(r.status === 200 && r.json?.visible === true, brief(r))
    const prof = await page('seeker', '/seeker/profile')
    ok(prof.includes('Du syns i talangpoolen'), 'profilen visar inte att jobbsökaren syns')
    const pool = await page('recruiter', '/recruiter/talent-pool')
    if (!pool.includes('Sölvi')) note('kandidaten syns inte i serverrenderad HTML på talangpoolen (kan laddas i webbläsaren)')
    const { data: log, error: logErr } = await admin.from('consent_events').select('*').eq('user_id', u.seeker.id)
    ok(!logErr && log?.length, `samtycket loggades inte i consent_events: ${logErr?.message ?? 'inga rader'}`)
  })
  await t('AI-förslag på utskick och skickat meddelande', async () => {
    const d = await call('recruiter', 'POST', '/api/candidate-invites', { job_id: jobId, seeker_id: u.seeker.id })
    ok(d.status === 200 && d.json?.draft, `förslag: ${brief(d)}`)
    const s = await call('recruiter', 'POST', '/api/candidate-invites', { job_id: jobId, seeker_id: u.seeker.id, message: d.json.draft })
    ok(s.status === 200, `skicka: ${brief(s)}`)
    ok(s.json?.message?.includes('skrivet med hjälp av AI'), 'AI-märkningen saknas i meddelandet')
    const { data: conv } = await admin.from('conversations').select('id').eq('recruiter_id', u.recruiter.id).eq('seeker_id', u.seeker.id).single()
    convId = conv.id
    const { data: n } = await admin.from('notifications').select('body').eq('user_id', u.seeker.id).eq('type', 'message')
    ok(n?.length === 1, 'jobbsökaren fick ingen notis')
    ok(n[0].body.includes('talangpoolen'), 'notisen förklarar inte varför meddelandet kom')
    return `${d.json.draft.length} tecken i förslaget`
  })
  await t('jobbsökaren läser och svarar, och svaret spåras', async () => {
    await page('seeker', '/messages')
    const o = await call('seeker', 'POST', '/api/candidate-invites/track', { conversation_id: convId, action: 'opened' })
    ok(o.status === 200, `öppnad: ${brief(o)}`)
    const m = await u.seeker.db.from('messages').insert({ conversation_id: convId, sender_id: u.seeker.id, content: 'Tack, det låter intressant!' }).select().single()
    ok(!m.error, `svar: ${m.error?.message}`)
    // Som i webbläsaren: notisen begärs efter att meddelandet sparats
    const nt = await call('seeker', 'POST', '/api/messages/notify', { message_id: m.data.id })
    ok(nt.status === 200 && nt.json?.notified === true, `notis om svaret: ${brief(nt)}`)
    const m2 = await u.seeker.db.from('messages').insert({ conversation_id: convId, sender_id: u.seeker.id, content: 'Jag kan prata i veckan.' }).select().single()
    const nt2 = await call('seeker', 'POST', '/api/messages/notify', { message_id: m2.data.id })
    ok(nt2.status === 200 && nt2.json?.notified === false, `andra meddelandet i rad gav en ny notis: ${brief(nt2)}`)
    const forged = await call('recruiter', 'POST', '/api/messages/notify', { message_id: m.data.id })
    ok(forged.status === 404, `någon annan än avsändaren kunde utlösa notisen (${forged.status})`)
    const r = await call('seeker', 'POST', '/api/candidate-invites/track', { conversation_id: convId, action: 'responded' })
    ok(r.status === 200, `svarad: ${brief(r)}`)
    const { data: inv } = await admin.from('candidate_invites').select('*').eq('conversation_id', convId).single()
    ok(inv.opened_at && inv.responded_at, `inbjudan uppdaterades inte (opened_at ${inv.opened_at}, responded_at ${inv.responded_at})`)
    const { data: msgs } = await u.recruiter.db.from('messages').select('content').eq('conversation_id', convId)
    ok(msgs?.some(x => x.content.includes('låter intressant')), 'rekryteraren ser inte svaret')
    const { data: rn } = await admin.from('notifications').select('id').eq('user_id', u.recruiter.id).eq('type', 'message')
    ok(rn?.length === 1, `rekryteraren fick ${rn?.length ?? 0} notiser om svaren, väntat 1`)
  })
  await t('rekryteraren kan inte skicka utskick till någon som stängt av synligheten', async () => {
    const off = await call('seeker', 'PUT', '/api/talent-pool/visibility', { visible: false })
    ok(off.status === 200 && off.json?.visible === false, brief(off))
    const prof = await page('seeker', '/seeker/profile')
    ok(prof.includes('Du syns inte i talangpoolen'), 'profilen visar inte att jobbsökaren inte syns')
    const inv = await call('recruiter', 'POST', '/api/candidate-invites', { job_id: jobId, seeker_id: u.seeker.id })
    ok(inv.status === 403, `utskick efter återkallat samtycke gav ${inv.status}`)
  })

  console.log('\nAnsökan och rekryterarens verktyg')
  await t('jobbsökaren söker jobbet', async () => {
    const r = await call('seeker', 'POST', '/api/applications/create', {
      job_id: jobId, phone: '070-000 00 00', availability: 'Enligt överenskommelse',
      cover_letter: 'Jag har arbetat med React och TypeScript i fem år och byggt tillgängliga komponentbibliotek. (Testansökan.)',
    })
    ok([200, 201].includes(r.status), brief(r))
    const { data } = await admin.from('applications').select('id').eq('job_id', jobId).eq('seeker_id', u.seeker.id).single()
    appId = data.id
  })
  await t('AI-matchning och manuellt överskriven poäng', async () => {
    const m = await call('recruiter', 'POST', '/api/ai/match-candidates', { job_id: jobId })
    ok(m.status === 200, `matchning: ${brief(m)}`)
    const o = await call('recruiter', 'POST', '/api/applications/override-score', { application_id: appId, override_score: 75, reason: 'Bedömd efter samtal, testmotivering.' })
    ok(o.status === 200, `överskrivning: ${brief(o)}`)
    const bad = await call('seeker', 'POST', '/api/applications/override-score', { application_id: appId, override_score: 100, reason: 'Försöker ändra min poäng.' })
    ok(bad.status === 403, `jobbsökaren kunde ändra poängen (${bad.status})`)
  })
  await t('anteckningar om kandidaten: skapa, ändra och läsa', async () => {
    const c = await call('recruiter', 'POST', '/api/candidate-notes', { seeker_id: u.seeker.id, note: 'Stark på tillgänglighet.', tags: ['frontend'] })
    ok([200, 201].includes(c.status), `skapa: ${brief(c)}`)
    const id = c.json?.note?.id ?? c.json?.id
    ok(id, 'anteckningens id saknas')
    const p = await call('recruiter', 'PATCH', '/api/candidate-notes', { id, note: 'Stark på tillgänglighet och tester.' })
    ok(p.status === 200, `ändra: ${brief(p)}`)
    const g = await call('recruiter', 'GET', `/api/candidate-notes?seeker_id=${u.seeker.id}`)
    ok(g.status === 200 && g.text.includes('tester'), `läsa: ${brief(g)}`)
    const s = await call('seeker', 'GET', `/api/candidate-notes?seeker_id=${u.seeker.id}`)
    ok(!s.text.includes('tester'), 'jobbsökaren kan läsa rekryterarens anteckningar')
  })
  await t('intervjuförslag: rekryteraren föreslår, kandidaten bekräftar', async () => {
    const times = [new Date(Date.now() + 3 * 86400e3), new Date(Date.now() + 4 * 86400e3)].map(d => d.toISOString())
    const c = await call('recruiter', 'POST', '/api/interview-schedule', { application_id: appId, proposed_times: times, location: 'Digitalt', notes: 'Testintervju' })
    ok([200, 201].includes(c.status), `förslag: ${brief(c)}`)
    scheduleId = c.json?.schedule?.id ?? c.json?.id
    if (!scheduleId) { const { data } = await admin.from('interview_schedules').select('id').eq('application_id', appId).single(); scheduleId = data?.id }
    ok(scheduleId, 'intervjuförslagets id saknas')
    const conf = await call('seeker', 'PATCH', '/api/interview-schedule', { action: 'confirm', id: scheduleId, confirmed_time: times[0] })
    ok(conf.status === 200, `bekräfta: ${brief(conf)}`)
  })
  await t('scorecard och AI-sammanfattning av intervjuer', async () => {
    const c = await call('recruiter', 'POST', '/api/interview-scorecards', {
      application_id: appId, stage: 'Intervju', overall_rating: 4, recommendation: 'yes', notes: 'Bra tekniska svar.',
      ratings: [{ question: 'React-erfarenhet', rating: 4, comment: 'Gedigen' }],
    })
    ok([200, 201].includes(c.status), `scorecard: ${brief(c)}`)
    const s = await call('recruiter', 'POST', '/api/ai/summarize-interview-feedback', { application_id: appId })
    ok(s.status === 200, `sammanfattning: ${brief(s)}`)
  })
  await t('rättviseanalys för annonsen', async () => {
    const r = await call('recruiter', 'POST', '/api/fairness/analyze', { job_id: jobId })
    ok(r.status === 200 || (r.status === 400 && /för få|Inga/i.test(r.text)), brief(r))
    return r.status === 200 ? 'analys klar' : 'för lite data, väntat svar'
  })
  await t('statusändring och kandidatens vy', async () => {
    const s = await call('recruiter', 'POST', '/api/applications/update-status', { application_id: appId, status: 'shortlisted' })
    ok(s.status === 200, brief(s))
    const html = await page('seeker', '/seeker/applications')
    ok(html.includes('React'), 'ansökan syns inte för kandidaten')
  })

  console.log('\nPublikt: anmälan och demo')
  await t('anmäl annons', async () => {
    await admin.from('rate_limits').delete().like('key', 'job-report:%')
    const r = await call(null, 'POST', '/api/jobs/report', { job_id: jobId, reason: 'Testanmälan från det automatiska testet.' })
    ok(r.status === 200, brief(r))
  })
  await t('demot på startsidan (AI)', async () => {
    const r = await call(null, 'POST', '/api/demo/match', { job_title: 'Frontendutvecklare', candidate_skills: ['React', 'TypeScript', 'CSS'] })
    ok(r.status === 200, brief(r))
    return `${r.json?.score ?? r.json?.result?.score ?? '?'} poäng`
  })

  console.log('\nBorttaget CV')
  await t('jobbsökaren tar bort sitt CV', async () => {
    const r = await call('seeker', 'DELETE', '/api/cv')
    ok(r.status === 200, brief(r))
    const { data } = await admin.from('cv_profiles').select('cv_text, skills').eq('seeker_id', u.seeker.id).maybeSingle()
    ok(!data || (!data.cv_text && !(data.skills?.length)), `CV-uppgifter finns kvar: ${JSON.stringify(data).slice(0, 160)}`)
  })
}

let fatal = null
try { await main() } catch (e) { fatal = e; console.error(`\n  ✗ Avbrutet: ${e.message}`) }
finally {
  for (const id of created) {
    await admin.from('ai_decision_logs').update({ triggered_by_user_id: null }).eq('triggered_by_user_id', id)
    const { error } = await admin.auth.admin.deleteUser(id)
    if (error) console.error(`  kunde inte radera testkonto ${id}: ${error.message}`)
  }
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 })
  const failed = results.filter(r => !r.ok)
  console.log(`\nTestkonton kvar: ${data.users.filter(x => x.email?.includes(`rekryo-e2x-${RUN}`)).length}`)
  console.log(`Kontroller: ${results.length - failed.length} av ${results.length} gick igenom`)
  if (failed.length) console.log(`Misslyckades:\n${failed.map(f => `  - ${f.name}: ${f.error}`).join('\n')}`)
  if (notes.length) console.log(`Att titta på:\n${notes.map(n => `  - ${n}`).join('\n')}`)
  console.log(fatal || failed.length ? 'RESULTAT: FEL HITTADES' : 'RESULTAT: ALLT FUNGERAR')
  process.exit(fatal || failed.length ? 1 : 0)
}
