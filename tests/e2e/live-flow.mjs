// Helflödestest mot en körande Rekryo (standard: https://rekryo.com).
//
// Går igenom det en testgrupp gör, i ordning, med två tillfälliga konton:
// registrering och e-postbekräftelse, onboarding, CV-uppladdning och AI-analys, annons
// (först pausad, publicerad efter godkännande), ansökan, AI-matchning, rekryterarens vy och
// CV-nedladdning, statusbeslut, kandidatens vy och begäran om granskning, karriärcoachen,
// sidor för båda rollerna, export och radering. Avbryter vid första fel och raderar alltid
// kontona efteråt.
//
// Gör riktiga AI-anrop (några kronor) och skickar två bekräftelsemejl till Resends
// testadress delivered@resend.dev, som tar emot utan att leverera vidare.
//
// Kör:  npm run test:e2e            (mot rekryo.com)
//       BASE_URL=http://localhost:3000 npm run test:e2e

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
const PASSWORD = `E2e-${RUN}-Aa1!x9`

const u = {}
const created = []
let step = 0
const findings = []

function ok(cond, msg) { if (!cond) throw new Error(msg) }
function log(msg) { console.log(`  ✓ ${msg}`) }
function note(msg) { findings.push(msg); console.log(`  ! ${msg}`) }
async function section(name, fn) { step++; console.log(`\n${step}. ${name}`); await fn() }

async function call(key, method, path, body, extra = {}) {
  const isForm = body instanceof FormData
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

async function page(key, path) {
  const r = await call(key, 'GET', path)
  ok(r.status === 200, `${path} gav ${r.status}${r.headers.get('location') ? ' → ' + r.headers.get('location') : ''}`)
  ok(!/Något gick fel|Application error|Internal Server Error/i.test(r.text), `${path} visar ett felmeddelande`)
  return r.text
}

async function signIn(key) {
  const db = createClient(URL_, ANON, { auth: { persistSession: false } })
  const { data, error } = await db.auth.signInWithPassword({ email: u[key].email, password: PASSWORD })
  if (error) throw new Error(`inloggning ${key}: ${error.message}`)
  const value = 'base64-' + Buffer.from(JSON.stringify(data.session)).toString('base64url')
  const name = `sb-${REF}-auth-token`
  const chunks = value.length <= 3180 ? [[name, value]] : value.match(/.{1,3180}/g).map((c, i) => [`${name}.${i}`, c])
  u[key].db = db
  u[key].cookie = chunks.map(([n, v]) => `${n}=${v}`).join('; ')
}

async function register(key, user_type, full_name) {
  const email = `delivered+rekryo-e2e-${RUN}-${key}@resend.dev`
  u[key] = { email }
  const body = { email, password: PASSWORD, user_type, full_name, accept_terms: true }

  // Först med ett annat lösenord, sedan igen, som när någon inte hittar mejlet och försöker
  // på nytt. Det senaste lösenordet ska gälla.
  const first = await call(null, 'POST', '/api/auth/register', { ...body, password: `Old-${PASSWORD}` })
  ok(first.status === 200, `registrering ${key}: ${first.status} ${first.text.slice(0, 150)}`)
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 })
  const user = data.users.find(x => x.email === email)
  ok(user, `kontot ${key} skapades inte`)
  created.push(user.id)
  u[key].id = user.id
  ok(!user.email_confirmed_at, `${key} är bekräftad utan att länken klickats`)

  const again = await call(null, 'POST', '/api/auth/register', body)
  ok(again.status === 200, `omregistrering ${key}: ${again.status} ${again.text.slice(0, 150)}`)
  const pre = await createClient(URL_, ANON, { auth: { persistSession: false } }).auth.signInWithPassword({ email, password: PASSWORD })
  ok(pre.error, `${key} kunde logga in före bekräftelse`)
  ok(/not confirmed/i.test(pre.error.message), `efter omregistrering gäller inte det nya lösenordet (${pre.error.message})`)

  // Mejlets länk kan inte läsas här. En ny länk av samma typ (signup) går genom samma
  // bekräftelseroute; lösenordet sätts om till samma värde för att länken ska kunna skapas.
  await admin.auth.admin.updateUserById(user.id, { password: PASSWORD })
  const { data: link, error } = await admin.auth.admin.generateLink({ type: 'signup', email, password: PASSWORD })
  if (error) throw error
  const c = await call(null, 'GET', `/api/auth/confirm?token_hash=${link.properties.hashed_token}&type=signup`)
  ok(c.status >= 300 && c.status < 400, `bekräftelselänken gav ${c.status}`)
  ok((c.headers.get('set-cookie') ?? '').includes(`sb-${REF}-auth-token`), 'bekräftelsen loggade inte in')
  const { data: after } = await admin.auth.admin.getUserById(user.id)
  ok(after.user.email_confirmed_at, `${key} blev inte bekräftad`)
  const { data: profile } = await admin.from('profiles').select('user_type').eq('id', user.id).single()
  ok(profile?.user_type === user_type, `${key} fick fel roll: ${profile?.user_type}`)
  await signIn(key)
  log(`${key}: registrerad två gånger (senaste lösenordet gäller), nekad före bekräftelse, bekräftad via länk, roll ${user_type}`)
}

const CV = `Kvisto Ralmberg
Frontendutvecklare, Göteborg

ERFARENHET
Frontendutvecklare, Exempelbolaget AB, 2020–2025
Byggde webbapplikationer i React och TypeScript. Ansvarade för komponentbibliotek och
tillgänglighet (WCAG 2.1). Arbetade med Next.js, REST-API:er och automatiska tester i Jest.

Webbutvecklare, Byrån AB, 2018–2020
Utvecklade webbplatser i JavaScript, HTML och CSS. Samarbetade med designers i Figma.

UTBILDNING
Kandidatexamen i datavetenskap, Göteborgs universitet, 2018

KOMPETENSER
React, TypeScript, JavaScript, Next.js, HTML, CSS, Jest, Git, Figma, tillgänglighet

SPRÅK
Svenska, engelska
`

async function main() {
  console.log(`Helflödestest mot ${BASE} (körning ${RUN})`)

  await section('Startsida och publika sidor', async () => {
    for (const p of ['/', '/login', '/register', '/privacy', '/terms', '/cookies', '/guidelines', '/about']) await page(null, p)
    log('alla publika sidor svarar 200 utan felmeddelande')
  })

  await section('Registrering och e-postbekräftelse', async () => {
    await register('seeker', 'job_seeker', 'Kvisto Ralmberg')
    await register('recruiter', 'recruiter', 'Ilvo Testrekryterare')
  })

  await section('Onboarding', async () => {
    const r = await call('seeker', 'GET', '/dashboard')
    ok(r.status >= 300 && (r.headers.get('location') ?? '').includes('/onboarding'), `ny användare skickades inte till onboarding (${r.status})`)
    await page('seeker', '/onboarding')
    for (const [key, headline] of [['seeker', 'Frontendutvecklare'], ['recruiter', 'Rekryterare på Testbolaget']]) {
      const { error } = await u[key].db.from('profiles').update({ headline, location: 'Göteborg', onboarding_complete: true }).eq('id', u[key].id)
      ok(!error, `onboarding ${key}: ${error?.message}`)
    }
    const tp = await call('seeker', 'PUT', '/api/talent-pool/visibility', { visible: false })
    ok(tp.status === 200, `talangpoolsvalet: ${tp.status}`)
    await page('seeker', '/dashboard')
    log('ny användare skickas till onboarding, och når instrumentpanelen efteråt')
  })

  await section('CV-uppladdning och AI-analys', async () => {
    const path = `${u.seeker.id}/${u.seeker.id}.txt`
    const up = await u.seeker.db.storage.from('cvs').upload(path, new Blob([CV], { type: 'text/plain' }), { upsert: true })
    ok(!up.error, `uppladdning: ${up.error?.message}`)
    const { data: { publicUrl } } = u.seeker.db.storage.from('cvs').getPublicUrl(path)
    const cvRow = await u.seeker.db.from('cv_profiles').upsert({ seeker_id: u.seeker.id, cv_url: publicUrl }, { onConflict: 'seeker_id' })
    ok(!cvRow.error, `cv_profiles: ${cvRow.error?.message}`)

    const form = new FormData()
    form.append('file', new Blob([CV], { type: 'text/plain' }), 'cv.txt')
    const ex = await call('seeker', 'POST', '/api/ai/extract-cv-text', form)
    ok(ex.status === 200 && ex.json?.text?.includes('React'), `textutläsning: ${ex.status} ${ex.text.slice(0, 120)}`)

    const t0 = Date.now()
    const an = await call('seeker', 'POST', '/api/ai/analyze-cv', { cv_text: ex.json.text })
    ok(an.status === 200, `CV-analys: ${an.status} ${an.text.slice(0, 150)}`)
    const skills = an.json.analysis?.skills ?? []
    ok(skills.length >= 3, `för få kompetenser: ${JSON.stringify(skills)}`)
    const analysisText = JSON.stringify(an.json.analysis)
    const at = analysisText.search(/Kvisto|Ralmberg/)
    ok(at === -1, `namnet finns i AI-analysen: …${analysisText.slice(Math.max(0, at - 80), at + 60)}…`)
    log(`AI-analys på ${((Date.now() - t0) / 1000).toFixed(1)} s: ${skills.length} kompetenser (${skills.slice(0, 5).join(', ')} …)`)
    await page('seeker', '/seeker/profile')
  })

  let jobId
  await section('Annons publiceras direkt', async () => {
    const r = await call('recruiter', 'POST', '/api/jobs/create', {
      title: `Frontendutvecklare (test ${RUN})`,
      description: 'Vi söker en frontendutvecklare som vill bygga tillgängliga webbapplikationer i React och TypeScript tillsammans med ett litet team. Testannons som raderas automatiskt.',
      requirements: 'Minst tre års erfarenhet av React och TypeScript.',
      skills_required: ['React', 'TypeScript', 'Next.js', 'Tillgänglighet', 'Jest'],
      location: 'Göteborg', work_type: 'hybrid',
    })
    ok(r.status === 200 || r.status === 201, `skapa annons: ${r.status} ${r.text.slice(0, 150)}`)
    jobId = r.json?.job?.id ?? r.json?.id
    if (!jobId) {
      const { data } = await admin.from('jobs').select('id').eq('recruiter_id', u.recruiter.id).single()
      jobId = data?.id
    }
    ok(jobId, 'annonsens id saknas')
    // Manuellt godkännande (sedan 2026-12-15): annonsen väntar tills rekryteraren är godkänd
    const { data: pending } = await admin.from('jobs').select('status').eq('id', jobId).single()
    ok(pending.status === 'paused', `annonsen publicerades utan godkännande: ${pending.status}`)
    const { data: rp } = await admin.from('profiles').select('recruiter_verified').eq('id', u.recruiter.id).single()
    ok(rp.recruiter_verified === false, 'rekryteraren godkändes utan granskning')
    const { data: sp } = await admin.from('profiles').select('recruiter_verified').eq('id', u.seeker.id).single()
    ok(sp.recruiter_verified !== true, 'jobbsökaren markerades som godkänd rekryterare')
    // Godkänn via granskningsroutens signerade länk, samma signatur som src/lib/admin-link.ts
    const exp = String(Date.now() + 60_000)
    const sig = createHmac('sha256', process.env.ADMIN_LINK_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY).update(`recruiter-review:${u.recruiter.id}:${exp}`).digest('base64url')
    const approve = await fetch(`${BASE}/api/admin/recruiters`, { method: 'POST', redirect: 'manual', body: new URLSearchParams({ id: u.recruiter.id, exp, sig, action: 'approve' }) })
    ok(approve.status === 303, `godkännandet misslyckades: ${approve.status}`)
    const { data: job } = await admin.from('jobs').select('status').eq('id', jobId).single()
    ok(job.status === 'active', `annonsen publicerades inte efter godkännandet: ${job.status}`)
    log('annonsen väntade på godkännande och publicerades när rekryteraren godkändes')
    await page('recruiter', '/recruiter/jobs')
  })

  let appId
  await section('Jobbsökaren hittar annonsen och söker', async () => {
    const list = await page('seeker', '/seeker/jobs')
    if (!list.includes(`test ${RUN}`)) note('annonsen syns inte i serverrenderad HTML på /seeker/jobs (kan laddas i webbläsaren); kontrollera manuellt')
    const detail = await page('seeker', `/seeker/jobs/${jobId}`)
    ok(detail.includes('Frontendutvecklare'), 'annonssidan visar inte annonsen')
    const r = await call('seeker', 'POST', '/api/applications/create', {
      job_id: jobId, phone: '070-000 00 00',
      cover_letter: 'Jag har arbetat med React och TypeScript i fem år och byggt tillgängliga komponentbibliotek. Jag vill gärna bidra till ert team. (Testansökan.)',
      availability: 'Enligt överenskommelse',
    })
    ok(r.status === 200 || r.status === 201, `ansökan: ${r.status} ${r.text.slice(0, 150)}`)
    const { data } = await admin.from('applications').select('id, match_score, status').eq('job_id', jobId).eq('seeker_id', u.seeker.id).single()
    ok(data, 'ansökan finns inte i databasen')
    appId = data.id
    const again = await call('seeker', 'POST', '/api/applications/create', { job_id: jobId, phone: '070-000 00 00', cover_letter: 'x'.repeat(90) })
    ok(again.status >= 400, `dubbelansökan tilläts (${again.status})`)
    log(`ansökan skickad (status ${data.status}), dubbelansökan nekas`)
    await new Promise(r => setTimeout(r, 2000))
    const { data: notes } = await admin.from('notifications').select('type').eq('user_id', u.recruiter.id).eq('type', 'new_application')
    ok(notes?.length === 1, 'rekryteraren fick ingen notis om den nya ansökan')
    log('rekryteraren fick en notis om ansökan')
  })

  await section('Rekryteraren matchar och granskar', async () => {
    const t0 = Date.now()
    const m = await call('recruiter', 'POST', '/api/ai/match-candidates', { job_id: jobId })
    ok(m.status === 200, `matchning: ${m.status} ${m.text.slice(0, 150)}`)
    const { data: app } = await admin.from('applications').select('match_score, ai_summary, skill_gaps').eq('id', appId).single()
    ok(typeof app.match_score === 'number', 'ingen poäng efter matchning')
    log(`AI-matchning på ${((Date.now() - t0) / 1000).toFixed(1)} s: ${app.match_score} poäng`)
    if (app.match_score < 50) note(`låg poäng (${app.match_score}) för en kandidat som passar annonsen väl; kontrollera motiveringen`)

    const html = await page('recruiter', `/recruiter/jobs/${jobId}/candidates`)
    ok(html.includes('Kvisto Ralmberg'), 'kandidatlistan visar inte kandidaten')
    const f = await call('recruiter', 'GET', `/api/cv/file?seeker=${u.seeker.id}`)
    ok([200, 302, 307].includes(f.status), `CV-filen: ${f.status} ${f.text.slice(0, 120)}`)
    log('kandidaten syns i listan och CV:t kan öppnas')

    const s = await call('recruiter', 'POST', '/api/applications/update-status', { application_id: appId, status: 'reviewed' })
    ok(s.status === 200, `statusändring: ${s.status} ${s.text.slice(0, 120)}`)
    const { data: logRows } = await admin.from('application_decision_log').select('event_type, to_status, actor_id').eq('application_id', appId)
    ok(logRows?.some(r => r.to_status === 'reviewed' && r.actor_id === u.recruiter.id), 'statusbeslutet loggades inte med rekryteraren')
    log('status ändrad till granskad och loggad med rekryteraren som beslutsfattare')
    for (const p of ['/recruiter/analytics', '/recruiter/fairness', '/recruiter/talent-pool', '/recruiter/shortlist', '/recruiter/company', '/recruiter/jobs/new', `/recruiter/jobs/${jobId}/edit`, '/messages', '/settings', '/settings/privacy']) await page('recruiter', p)
    log('alla rekryterarsidor svarar 200')
  })

  await section('Kandidaten ser sin bedömning och begär granskning', async () => {
    const html = await page('seeker', '/seeker/applications')
    ok(html.includes('Frontendutvecklare'), 'ansökan syns inte för kandidaten')
    const r = await call('seeker', 'POST', '/api/applications/request-review', { application_id: appId, note: 'Testbegäran.' })
    ok(r.status === 200, `granskningsbegäran: ${r.status} ${r.text.slice(0, 120)}`)
    const { data: n } = await admin.from('notifications').select('type').eq('user_id', u.recruiter.id).eq('type', 'review_requested')
    ok(n?.length === 1, 'rekryteraren notifierades inte om granskningsbegäran')
    log('granskningsbegäran skickad och rekryteraren notifierad')
    for (const p of ['/seeker/jobs', '/seeker/saved', '/seeker/preferences', '/seeker/coach', '/messages', '/settings', '/settings/privacy']) await page('seeker', p)
    log('alla jobbsökarsidor svarar 200')
  })

  await section('Karriärcoachen', async () => {
    const t0 = Date.now()
    const r = await call('seeker', 'POST', '/api/ai/career-coach', { messages: [{ role: 'user', content: 'Ge mig ett kort tips inför min ansökan som frontendutvecklare.' }] })
    ok(r.status === 200, `coach: ${r.status} ${r.text.slice(0, 150)}`)
    ok(r.text.length > 50, 'coachen svarade inte')
    log(`coachen svarade på ${((Date.now() - t0) / 1000).toFixed(1)} s (${r.text.length} tecken)`)
  })

  await section('Export', async () => {
    for (const key of ['seeker', 'recruiter']) {
      const r = await call(key, 'GET', '/api/gdpr/export')
      ok(r.status === 200 && r.json, `export ${key}: ${r.status}`)
      const others = JSON.stringify(r.json).includes(key === 'seeker' ? u.recruiter.email : u.seeker.email)
      ok(!others, `exporten för ${key} innehåller den andras e-post`)
    }
    log('båda kan exportera sina uppgifter, och exporten innehåller inte den andras e-post')
  })

  await section('Radering', async () => {
    for (const key of ['recruiter', 'seeker']) {
      const r = await call(key, 'POST', '/api/gdpr/delete')
      ok(r.status === 200, `radering ${key}: ${r.status} ${r.text.slice(0, 150)}`)
      const { data } = await admin.auth.admin.getUserById(u[key].id)
      ok(!data?.user, `${key} finns kvar efter radering`)
      created.splice(created.indexOf(u[key].id), 1)
    }
    const { data: files } = await admin.storage.from('cvs').list(u.seeker.id)
    ok(!files?.length, 'CV-filen finns kvar efter radering')
    const { count } = await admin.from('applications').select('id', { count: 'exact', head: true }).eq('id', appId)
    ok(count === 0, 'ansökan finns kvar efter radering')
    log('båda kontona, CV-filen och ansökan är raderade')
  })
}

let failed = null
try { await main() } catch (e) { failed = e; console.error(`\n  ✗ Steg ${step} misslyckades: ${e.message}`) }
finally {
  for (const id of created) {
    await admin.from('ai_decision_logs').update({ triggered_by_user_id: null }).eq('triggered_by_user_id', id)
    const { error } = await admin.auth.admin.deleteUser(id)
    if (error) console.error(`  kunde inte radera testkonto ${id}: ${error.message}`)
  }
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 })
  console.log(`\nTestkonton kvar: ${data.users.filter(x => x.email?.includes(`rekryo-e2e-${RUN}`)).length}`)
  if (findings.length) console.log(`Att titta på:\n${findings.map(f => `  - ${f}`).join('\n')}`)
  console.log(failed ? 'RESULTAT: MISSLYCKADES' : 'RESULTAT: HELA FLÖDET FUNGERAR')
  process.exit(failed ? 1 : 0)
}
