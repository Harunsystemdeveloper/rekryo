// Behörighetstester mot riktig databas och riktiga API-routes.
//
// Skapar tillfälliga konton (två godkända rekryterare från olika företag, två jobbsökare),
// försöker komma åt andras uppgifter genom att byta id:n i databasfrågor och API-anrop,
// och raderar allt efteråt. Varje nekande test har en positiv kontroll, så att ett tomt
// svar inte råkar räknas som skydd när frågan i själva verket var fel.
//
// Kör:  npm run dev   (i ett annat fönster)
//       npm run test:security
// Mot annan server: BASE_URL=https://... npm run test:security  (standard: http://localhost:3000)
//
// Testerna skickar inga mejl och gör inga AI-anrop som lyckas: alla AI-routes anropas
// bara av konton som ska nekas.

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createClient } from '@supabase/supabase-js'

for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const i = line.indexOf('=')
  if (i > 0 && !line.startsWith('#')) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^["']|["']$/g, '')
}

const BASE = process.env.BASE_URL ?? 'http://localhost:3000'
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const admin = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const REF = new URL(URL_).hostname.split('.')[0]
const RUN = Math.random().toString(36).slice(2, 8)
const PASSWORD = `Test-${RUN}-Aa1!x9`

const users = {}
const ids = {}

async function makeUser(key, user_type, verified = false) {
  const email = `rekryo-test-${RUN}-${key}@example.com`
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { user_type, full_name: `Test ${key}` } })
  if (error) throw error
  const id = data.user.id
  await admin.from('profiles').update({ onboarding_complete: true, recruiter_verified: verified }).eq('id', id)
  const db = createClient(URL_, ANON, { auth: { persistSession: false } })
  const { data: s, error: e2 } = await db.auth.signInWithPassword({ email, password: PASSWORD })
  if (e2) throw e2
  // Samma cookie som @supabase/ssr sätter, delad i bitar om 3180 tecken
  const value = 'base64-' + Buffer.from(JSON.stringify(s.session)).toString('base64url')
  const name = `sb-${REF}-auth-token`
  const chunks = value.length <= 3180 ? [[name, value]] : value.match(/.{1,3180}/g).map((c, i) => [`${name}.${i}`, c])
  users[key] = { id, db, cookie: chunks.map(([n, v]) => `${n}=${v}`).join('; ') }
}

async function api(key, method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    redirect: 'manual',
    headers: { cookie: users[key]?.cookie ?? '', 'content-type': 'application/json', origin: BASE },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* html eller tomt */ }
  return { status: res.status, json, text }
}

// En nekad begäran: 4xx, och aldrig 2xx eller 3xx (en omdirigering kan dölja ett fel)
const denied = (r, msg) => assert.ok(r.status >= 400 && r.status < 500, `${msg}: fick ${r.status} ${r.text.slice(0, 120)}`)

before(async () => {
  await makeUser('recA', 'recruiter', true)
  await makeUser('recB', 'recruiter', true)
  await makeUser('seek1', 'job_seeker')
  await makeUser('seek2', 'job_seeker')

  const job = (recruiter, title) => admin.from('jobs').insert({
    recruiter_id: users[recruiter].id, title, status: 'active',
    description: 'Testannons för behörighetstester. Raderas automatiskt efter testkörningen.',
    skills_required: ['React'],
  }).select('id').single()
  ids.jobA = (await job('recA', `Test A ${RUN}`)).data.id
  ids.jobB = (await job('recB', `Test B ${RUN}`)).data.id

  await admin.from('cv_profiles').insert({ seeker_id: users.seek1.id, cv_text: 'HEMLIG CV-TEXT', skills: ['React'], ai_summary: 'Sammanfattning' })
  await admin.storage.from('cvs').upload(`${users.seek1.id}/cv.pdf`, Buffer.from('%PDF-1.4 test'), { contentType: 'application/pdf' })

  const { data: app, error } = await admin.from('applications').insert({
    job_id: ids.jobA, seeker_id: users.seek1.id, match_score: 70, status: 'pending',
    cover_letter: 'Personligt brev för behörighetstest.',
  }).select('id').single()
  if (error) throw error
  ids.app = app.id

  const { data: iv, error: e3 } = await admin.from('interview_schedules').insert({
    application_id: ids.app, recruiter_id: users.recA.id, seeker_id: users.seek1.id,
    proposed_times: [new Date(Date.now() + 864e5).toISOString()], location: 'Kontoret',
  }).select('id').single()
  if (e3) throw e3
  ids.interview = iv.id
})

after(async () => {
  await admin.storage.from('cvs').remove([`${users.seek1?.id}/cv.pdf`])
  // Samma nollställning som 0033 gör, så att städningen fungerar även innan den är körd
  for (const u of Object.values(users)) {
    await admin.from('ai_decision_logs').update({ triggered_by_user_id: null }).eq('triggered_by_user_id', u.id)
    await admin.from('ai_decision_logs').update({ reviewed_by: null }).eq('reviewed_by', u.id)
  }
  await admin.from('ai_decision_logs').update({ job_id: null, application_id: null }).in('job_id', [ids.jobA, ids.jobB].filter(Boolean))
  for (const u of Object.values(users)) {
    const { error } = await admin.auth.admin.deleteUser(u.id)
    if (error && !/not.?found/i.test(error.message)) console.error(`kunde inte radera testkonto: ${error.message}`)
  }
  // Kontrollera att inget blev kvar
  const left = await admin.from('profiles').select('id').in('id', Object.values(users).map(u => u.id))
  assert.equal(left.data?.length ?? 0, 0, 'testkonton finns kvar')
})

// --- Positiva kontroller: ägaren kommer åt sina egna uppgifter ---

test('kontroll: rekryterare A ser ansökan till sitt eget jobb', async () => {
  const { data } = await users.recA.db.from('applications').select('id').eq('id', ids.app)
  assert.equal(data.length, 1)
})

test('kontroll: rekryterare A kan läsa anteckningar om sin kandidat via API', async () => {
  const r = await api('recA', 'GET', `/api/candidate-notes?seeker_id=${users.seek1.id}`)
  assert.equal(r.status, 200, r.text.slice(0, 200))
})

test('kontroll: jobbsökare 1 ser sin egen ansökan och sitt CV', async () => {
  assert.equal((await users.seek1.db.from('applications').select('id').eq('id', ids.app)).data.length, 1)
  assert.equal((await users.seek1.db.from('cv_profiles').select('seeker_id').eq('seeker_id', users.seek1.id)).data.length, 1)
})

// --- Rekryterare B (annat företag) försöker nå A:s kandidat ---

test('B ser inte ansökan till A:s jobb i databasen', async () => {
  const { data } = await users.recB.db.from('applications').select('id, cover_letter').eq('job_id', ids.jobA)
  assert.equal(data.length, 0)
})

test('B ser inte kandidatens profil, men A gör det', async () => {
  assert.equal((await users.recA.db.from('profiles').select('id').eq('id', users.seek1.id)).data.length, 1, 'kontroll: A ser sin sökande')
  assert.equal((await users.recB.db.from('profiles').select('id').eq('id', users.seek1.id)).data.length, 0)
})

test('B ser inte kandidatens CV-data eller AI-loggar i databasen', async () => {
  assert.equal((await users.recB.db.from('cv_profiles').select('cv_text').eq('seeker_id', users.seek1.id)).data.length, 0)
  assert.equal((await users.recB.db.from('ai_decision_logs').select('id').eq('subject_user_id', users.seek1.id)).data.length, 0)
  assert.equal((await users.recB.db.from('candidate_demographics').select('seeker_id').eq('seeker_id', users.seek1.id)).data?.length ?? 0, 0)
})

test('B kan inte ändra status eller poäng direkt i databasen', async () => {
  await users.recB.db.from('applications').update({ status: 'rejected', match_score: 1 }).eq('id', ids.app)
  const { data } = await admin.from('applications').select('status, match_score').eq('id', ids.app).single()
  assert.deepEqual(data, { status: 'pending', match_score: 70 })
})

test('B kan inte ändra A:s annons direkt i databasen', async () => {
  await users.recB.db.from('jobs').update({ title: 'Kapad' }).eq('id', ids.jobA)
  const { data } = await admin.from('jobs').select('title').eq('id', ids.jobA).single()
  assert.equal(data.title, `Test A ${RUN}`)
})

test('B kan inte ladda ner kandidatens CV-fil från lagringen', async () => {
  const { data } = await users.recB.db.storage.from('cvs').download(`${users.seek1.id}/cv.pdf`)
  assert.equal(data, null)
})

test('B nekas via API: statusändring, poängändring, CV-fil', async () => {
  denied(await api('recB', 'POST', '/api/applications/update-status', { application_id: ids.app, status: 'rejected' }), 'update-status')
  denied(await api('recB', 'POST', '/api/applications/override-score', { application_id: ids.app, override_score: 5, reason: 'Försök att ändra annans kandidat' }), 'override-score')
  denied(await api('recB', 'GET', `/api/cv/file?seeker=${users.seek1.id}`), 'cv/file')
  const { data } = await admin.from('applications').select('status, match_score').eq('id', ids.app).single()
  assert.deepEqual(data, { status: 'pending', match_score: 70 })
})

test('B nekas via API: anteckningar, bedömningar, intervjuer om A:s kandidat', async () => {
  denied(await api('recB', 'POST', '/api/candidate-notes', { seeker_id: users.seek1.id, note: 'Otillåten anteckning' }), 'candidate-notes POST')
  denied(await api('recB', 'POST', '/api/interview-scorecards', { application_id: ids.app, overall_rating: 1 }), 'interview-scorecards POST')
  denied(await api('recB', 'POST', '/api/interview-schedule', { application_id: ids.app, proposed_times: [new Date(Date.now() + 864e5).toISOString()] }), 'interview-schedule POST')
  const sc = await api('recB', 'GET', `/api/interview-scorecards?application_id=${ids.app}`)
  assert.ok(sc.status >= 400 || (Array.isArray(sc.json?.scorecards ?? sc.json) && (sc.json?.scorecards ?? sc.json).length === 0), `scorecards GET läckte: ${sc.text.slice(0, 120)}`)
  const { data: notes } = await admin.from('candidate_notes').select('id').eq('seeker_id', users.seek1.id)
  assert.equal(notes.length, 0, 'en anteckning skapades')
})

test('B nekas via API: A:s annons, matchning, rättviseanalys, AI-sammanfattning', async () => {
  denied(await api('recB', 'POST', '/api/jobs/update', { job_id: ids.jobA, title: 'Kapad annons', description: 'x'.repeat(60), status: 'closed' }), 'jobs/update')
  denied(await api('recB', 'POST', '/api/ai/match-candidates', { job_id: ids.jobA }), 'match-candidates')
  denied(await api('recB', 'POST', '/api/fairness/analyze', { job_id: ids.jobA }), 'fairness/analyze')
  denied(await api('recB', 'POST', '/api/ai/summarize-interview-feedback', { application_id: ids.app }), 'summarize-interview-feedback')
  const { data } = await admin.from('jobs').select('status').eq('id', ids.jobA).single()
  assert.equal(data.status, 'active')
})

test('B kan inte bjuda in en kandidat som inte är synlig i talangpoolen', async () => {
  denied(await api('recB', 'POST', '/api/candidate-invites', { job_id: ids.jobB, seeker_id: users.seek1.id }), 'candidate-invites eget jobb')
  denied(await api('recB', 'POST', '/api/candidate-invites', { job_id: ids.jobA, seeker_id: users.seek1.id }), 'candidate-invites A:s jobb')
})

// --- Jobbsökare 2 försöker nå jobbsökare 1 ---

test('jobbsökare 2 ser inte jobbsökare 1:s ansökan eller CV', async () => {
  assert.equal((await users.seek2.db.from('applications').select('id').eq('id', ids.app)).data.length, 0)
  assert.equal((await users.seek2.db.from('cv_profiles').select('cv_text').eq('seeker_id', users.seek1.id)).data.length, 0)
  assert.equal((await users.seek2.db.storage.from('cvs').download(`${users.seek1.id}/cv.pdf`)).data, null)
  denied(await api('seek2', 'GET', `/api/cv/file?seeker=${users.seek1.id}`), 'cv/file')
})

test('jobbsökare 2 kan inte ta bort, ändra eller begära granskning av annans ansökan', async () => {
  await users.seek2.db.from('applications').delete().eq('id', ids.app)
  await users.seek2.db.from('applications').update({ cover_letter: 'ändrad' }).eq('id', ids.app)
  denied(await api('seek2', 'POST', '/api/applications/request-review', { application_id: ids.app }), 'request-review')
  denied(await api('seek2', 'POST', '/api/applications/update-status', { application_id: ids.app, status: 'accepted' }), 'update-status')
  const { data } = await admin.from('applications').select('status, cover_letter').eq('id', ids.app).single()
  assert.deepEqual(data, { status: 'pending', cover_letter: 'Personligt brev för behörighetstest.' })
})

test('jobbsökare kan inte göra sig själv till rekryterare eller godkänna sig', async () => {
  await users.seek2.db.from('profiles').update({ user_type: 'recruiter', recruiter_verified: true }).eq('id', users.seek2.id)
  const { data } = await admin.from('profiles').select('user_type, recruiter_verified').eq('id', users.seek2.id).single()
  assert.deepEqual(data, { user_type: 'job_seeker', recruiter_verified: false })
})

test('jobbsökare kan inte skapa annonser eller kandidatanteckningar direkt i databasen', async () => {
  await users.seek2.db.from('jobs').insert({ recruiter_id: users.seek2.id, title: 'Falsk annons', description: 'x'.repeat(60), status: 'active' })
  await users.seek2.db.from('candidate_notes').insert({ recruiter_id: users.seek2.id, seeker_id: users.seek1.id, note: 'x' })
  assert.equal((await admin.from('jobs').select('id').eq('recruiter_id', users.seek2.id)).data.length, 0)
  assert.equal((await admin.from('candidate_notes').select('id').eq('seeker_id', users.seek1.id)).data.length, 0)
})

test('jobbsökare kan inte skriva AI-fälten i sin CV-profil eller gå med i talangpoolen förbi API:t', async () => {
  await users.seek1.db.from('cv_profiles').update({ ai_summary: 'Bästa kandidaten någonsin', talent_pool_visible: true }).eq('seeker_id', users.seek1.id)
  const { data } = await admin.from('cv_profiles').select('ai_summary, talent_pool_visible').eq('seeker_id', users.seek1.id).single()
  assert.deepEqual(data, { ai_summary: 'Sammanfattning', talent_pool_visible: false })
})

test('lagringen: fel filtyp nekas, och ingen kan lägga filer i någon annans mapp', async () => {
  const exe = await users.seek1.db.storage.from('cvs').upload(`${users.seek1.id}/evil.html`, Buffer.from('<script>alert(1)</script>'), { contentType: 'text/html' })
  assert.ok(exe.error, 'en html-fil laddades upp som CV')
  const other = await users.seek2.db.storage.from('cvs').upload(`${users.seek1.id}/planted.pdf`, Buffer.from('%PDF-1.4'), { contentType: 'application/pdf' })
  assert.ok(other.error, 'jobbsökare 2 lade en fil i jobbsökare 1:s mapp')
  await admin.storage.from('cvs').remove([`${users.seek1.id}/evil.html`, `${users.seek1.id}/planted.pdf`])
})

test('ingen användare kan skriva egna rader i AI-beslutsloggen', async () => {
  await users.seek1.db.from('ai_decision_logs').insert({ subject_user_id: users.seek1.id, decision_type: 'match_score', score: 100, model_id: 'fake' })
  assert.equal((await admin.from('ai_decision_logs').select('id').eq('subject_user_id', users.seek1.id)).data.length, 0)
})

test('kandidaten kan bara bekräfta eller avboka en intervju, inte ändra den', async () => {
  await users.seek1.db.from('interview_schedules').update({ location: 'Ändrad' }).eq('id', ids.interview)
  const { data } = await admin.from('interview_schedules').select('location').eq('id', ids.interview).single()
  assert.equal(data.location, 'Kontoret')
})

test('jobbsökare kan inte sätta sin egen matchpoäng', async () => {
  await users.seek1.db.from('applications').update({ match_score: 100 }).eq('id', ids.app)
  const { data } = await admin.from('applications').select('match_score').eq('id', ids.app).single()
  assert.equal(data.match_score, 70)
})

test('exporten innehåller bara den egna användarens uppgifter', async () => {
  const r = await api('seek2', 'GET', '/api/gdpr/export')
  assert.equal(r.status, 200)
  assert.ok(!r.text.includes(users.seek1.id), 'exporten innehåller jobbsökare 1:s id')
  assert.ok(!r.text.includes('HEMLIG CV-TEXT'))
})

// --- Talangpoolen. Loggen kräver migration 0034. ---

test('talangpoolen: synlig bara medan samtycket gäller, och samtycket loggas (0034)', async () => {
  assert.equal((await users.recB.db.from('profiles').select('id').eq('id', users.seek1.id)).data.length, 0, 'synlig före samtycke')
  assert.equal((await api('seek1', 'PUT', '/api/talent-pool/visibility', { visible: true })).status, 200)
  assert.equal((await users.recB.db.from('profiles').select('id').eq('id', users.seek1.id)).data.length, 1, 'kontroll: synlig med samtycke')
  assert.equal((await api('seek1', 'PUT', '/api/talent-pool/visibility', { visible: false })).status, 200)
  assert.equal((await users.recB.db.from('profiles').select('id').eq('id', users.seek1.id)).data.length, 0, 'synlig efter återkallat samtycke')
  denied(await api('recB', 'POST', '/api/candidate-invites', { job_id: ids.jobB, seeker_id: users.seek1.id }), 'inbjudan efter återkallat samtycke')
  const { data } = await admin.from('consent_events').select('consent_type, action').eq('user_id', users.seek1.id).order('created_at')
  assert.deepEqual(data, [{ consent_type: 'talent_pool', action: 'given' }, { consent_type: 'talent_pool', action: 'withdrawn' }])
  assert.equal((await users.recB.db.from('consent_events').select('id').eq('user_id', users.seek1.id)).data?.length ?? 0, 0, 'rekryterare ser samtyckesloggen')
})

// --- Mänsklig kontroll (art. 22). Kräver migrationerna 0030 och 0032. ---

test('statusändring loggas med vem som gjorde den och poängen vid tillfället (0030)', async () => {
  // Direkt i databasen, inte via API:t, så att inget statusmejl skickas
  await users.recA.db.from('applications').update({ status: 'reviewed' }).eq('id', ids.app)
  const { data } = await admin.from('application_decision_log').select('actor_id, from_status, to_status, match_score_at_time').eq('application_id', ids.app).eq('event_type', 'status_change')
  assert.deepEqual(data, [{ actor_id: users.recA.id, from_status: 'pending', to_status: 'reviewed', match_score_at_time: 70 }])
  assert.equal((await users.recB.db.from('application_decision_log').select('id').eq('application_id', ids.app)).data?.length ?? 0, 0, 'B ser A:s beslutslogg')
})

test('kandidaten kan begära mänsklig granskning en gång, och rekryteraren notifieras (0030)', async () => {
  const first = await api('seek1', 'POST', '/api/applications/request-review', { application_id: ids.app, note: 'Jag har erfarenheten under ett annat namn.' })
  assert.equal(first.status, 200, first.text.slice(0, 200))
  const again = await api('seek1', 'POST', '/api/applications/request-review', { application_id: ids.app })
  assert.equal(again.status, 409)
  const { data: n } = await admin.from('notifications').select('type').eq('user_id', users.recA.id).eq('type', 'review_requested')
  assert.equal(n.length, 1)
})

test('rekryterarens justering hålls isär från AI:ns poäng (0032)', async () => {
  const r1 = await api('recA', 'POST', '/api/applications/override-score', { application_id: ids.app, override_score: 55, reason: 'Saknar körkort som krävs för tjänsten' })
  assert.equal(r1.status, 200, r1.text.slice(0, 200))
  const r2 = await api('recA', 'POST', '/api/applications/override-score', { application_id: ids.app, override_score: 60, reason: 'Har körkort enligt intervjun, justerar igen' })
  assert.equal(r2.status, 200)
  const { data } = await admin.from('applications').select('match_score, ai_match_score').eq('id', ids.app).single()
  assert.deepEqual(data, { match_score: 60, ai_match_score: 70 })
  const { data: logs } = await admin.from('ai_decision_logs').select('decision_data').eq('application_id', ids.app).eq('model_id', 'human')
  assert.ok(logs.every(l => l.decision_data.original_ai_score === 70), 'andra justeringen loggade fel ursprungspoäng')
})

test('en rekryterare som justerat en poäng kan radera sitt konto, och allt om hen försvinner (0033)', async () => {
  // Körs efter justeringstestet ovan, så det finns en loggrad som pekar på A och A:s ansökan
  const r = await api('recA', 'POST', '/api/gdpr/delete')
  assert.equal(r.status, 200, r.text.slice(0, 200))
  assert.equal((await admin.auth.admin.getUserById(users.recA.id)).data.user, null, 'kontot finns kvar')
  assert.equal((await admin.from('jobs').select('id').eq('recruiter_id', users.recA.id)).data.length, 0)
  assert.equal((await admin.from('ai_decision_logs').select('id').eq('triggered_by_user_id', users.recA.id)).data.length, 0)
})

test('rate limiting: granskningsbegäran stoppas efter 20 försök per timme', async () => {
  // Påhittat ansöknings-id: gränsen kontrolleras före allt annat, så inget skrivs
  const fake = '00000000-0000-4000-8000-000000000000'
  // Tidigare tester kan ha använt av kvoten
  await admin.from('rate_limits').delete().like('key', `request-review:${users.seek2.id}`)
  const statuses = []
  for (let i = 0; i < 21; i++) statuses.push((await api('seek2', 'POST', '/api/applications/request-review', { application_id: fake })).status)
  assert.ok(statuses.slice(0, 20).every(s => s !== 429), `stoppades för tidigt: ${statuses.join(',')}`)
  assert.equal(statuses[20], 429)
  await admin.from('rate_limits').delete().like('key', `%:${users.seek2.id}`)
})

test('talangpoolen: en godkänd rekryterare utan koppling ser profilen men aldrig CV-text, CV-fil eller kontaktuppgifter', async () => {
  // Rekryterare godkänns automatiskt vid registrering, så vem som helst kan nå talangpoolen
  await makeUser('poolRec', 'recruiter', true)
  await makeUser('poolSeek', 'job_seeker')
  const seeker = users.poolSeek.id
  const path = `${seeker}/${seeker}.txt`
  const secret = /0709998877|pool\.hemlig@example\.org/
  await admin.storage.from('cvs').upload(path, new Blob(['CV 0709998877 pool.hemlig@example.org'], { type: 'text/plain' }))
  await admin.from('cv_profiles').upsert({
    seeker_id: seeker, cv_url: path, cv_text: 'Tel 0709998877, pool.hemlig@example.org, React',
    skills: ['React'], experience_years: 5, ai_summary: 'Erfaren utvecklare',
    talent_pool_visible: true, talent_pool_consent_at: new Date().toISOString(),
  }, { onConflict: 'seeker_id' })
  const rec = users.poolRec

  // Positiv kontroll: profilen syns, som talangpoolen är tänkt
  const { data: prof } = await rec.db.from('profiles').select('id').eq('id', seeker)
  assert.equal(prof?.length, 1, 'kandidaten i talangpoolen syns inte alls')
  const page = await api('poolRec', 'GET', '/recruiter/talent-pool')
  assert.ok(page.text.includes('Test poolSeek'), 'talangpoolssidan visar inte kandidaten')

  const { data: cv } = await rec.db.from('cv_profiles').select('*').eq('seeker_id', seeker)
  assert.ok(!secret.test(JSON.stringify(cv ?? [])), 'CV-texten med kontaktuppgifter syns')
  assert.equal((await rec.db.storage.from('cvs').download(path)).data, null, 'CV-filen kan laddas ner')
  assert.equal((await rec.db.storage.from('cvs').createSignedUrl(path, 60)).data, null, 'signerad länk till CV-filen skapades')
  denied(await api('poolRec', 'GET', `/api/cv/file?seeker=${seeker}`), 'cv/file för kandidat i talangpoolen')
  assert.ok(!secret.test(page.text) && !page.text.includes(`-poolSeek@`), 'talangpoolssidan visar kontaktuppgifter')
  await admin.storage.from('cvs').remove([path])
})

// --- Utan inloggning ---

test('anonym användare kommer inte åt personuppgifter', async () => {
  const anon = createClient(URL_, ANON, { auth: { persistSession: false } })
  // Rekryterarprofiler är publika med avsikt (de hör till publika annonser), jobbsökares inte
  assert.equal((await anon.from('profiles').select('id').eq('user_type', 'job_seeker').limit(1)).data?.length ?? 0, 0, 'anonym läste en jobbsökarprofil')
  for (const table of ['cv_profiles', 'applications', 'ai_decision_logs', 'candidate_demographics', 'messages', 'notifications']) {
    const { data } = await anon.from(table).select('*').limit(1)
    assert.equal(data?.length ?? 0, 0, `anonym läste ${table}`)
  }
  const r = await fetch(`${BASE}/api/gdpr/export`, { redirect: 'manual' })
  assert.ok(r.status >= 300, 'export utan inloggning')
})
