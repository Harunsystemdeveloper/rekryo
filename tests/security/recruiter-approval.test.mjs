// Manuellt godkännande av rekryterare (sedan 2026-12-15), mot riktig databas och riktiga routes.
//
// En ny rekryterare registreras via /api/auth/register precis som i formuläret, och testet
// kontrollerar att kontot inte kan publicera annonser, öppna talangpoolen eller skriva till
// kandidater förrän det har godkänts via den signerade granskningslänken. Sedan godkänns och
// dras godkännandet in, och annonserna följer med. Allt raderas efteråt.
//
// Skickar mejl, men bara till Resends testadresser (delivered+...@resend.dev): bekräftelse-
// och godkännandemejlet. Starta servern med OPERATOR_ALERT_EMAIL=delivered@resend.dev, så
// att notiserna om nya annonser inte går till den riktiga inkorgen.
//
// Kör:  npm run test:security   (BASE_URL=http://localhost:3100 för en annan server)

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHmac } from 'node:crypto'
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
const EMAIL = `delivered+rekryo-approval-${RUN}@resend.dev`

const state = { id: null, cookie: '', db: null, seekerId: null, jobId: null }

// Samma signatur som src/lib/admin-link.ts
function reviewParams(id, exp = Date.now() + 60_000) {
  const key = process.env.ADMIN_LINK_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  const sig = createHmac('sha256', key).update(`recruiter-review:${id}:${exp}`).digest('base64url')
  return { exp: String(exp), sig }
}

async function api(method, path, body, cookie = state.cookie) {
  const res = await fetch(BASE + path, {
    method,
    redirect: 'manual',
    headers: { cookie, 'content-type': 'application/json', origin: BASE },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* html eller tomt */ }
  return { status: res.status, json, text }
}

async function review(action, params) {
  const form = new URLSearchParams({ id: state.id, action, ...params })
  const res = await fetch(BASE + '/api/admin/recruiters', { method: 'POST', redirect: 'manual', body: form })
  return res.status
}

const jobStatus = async () => (await admin.from('jobs').select('status').eq('id', state.jobId).single()).data.status
const verified = async () => (await admin.from('profiles').select('recruiter_verified').eq('id', state.id).single()).data.recruiter_verified

before(async () => {
  // Registrering som i formuläret
  const reg = await api('POST', '/api/auth/register', { email: EMAIL, password: PASSWORD, user_type: 'recruiter', full_name: `Test Granskning ${RUN}`, accept_terms: true }, '')
  assert.equal(reg.status, 200, `registreringen misslyckades: ${reg.text.slice(0, 200)}`)
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 })
  const user = list.users.find(u => u.email === EMAIL)
  assert.ok(user, 'kontot skapades inte')
  state.id = user.id

  // E-posten bekräftas och onboardingen markeras klar, så att bara godkännandet saknas
  await admin.auth.admin.updateUserById(state.id, { email_confirm: true })
  await admin.from('profiles').update({ onboarding_complete: true }).eq('id', state.id)
  state.db = createClient(URL_, ANON, { auth: { persistSession: false } })
  const { data: s, error } = await state.db.auth.signInWithPassword({ email: EMAIL, password: PASSWORD })
  if (error) throw error
  const value = 'base64-' + Buffer.from(JSON.stringify(s.session)).toString('base64url')
  const name = `sb-${REF}-auth-token`
  const chunks = value.length <= 3180 ? [[name, value]] : value.match(/.{1,3180}/g).map((c, i) => [`${name}.${i}`, c])
  state.cookie = chunks.map(([n, v]) => `${n}=${v}`).join('; ')

  // En jobbsökare i talangpoolen, som den nya rekryteraren inte ska kunna kontakta
  const { data: seeker } = await admin.auth.admin.createUser({ email: `rekryo-test-${RUN}-pool@example.com`, password: PASSWORD, email_confirm: true, user_metadata: { user_type: 'job_seeker', full_name: `Test Pool ${RUN}` } })
  state.seekerId = seeker.user.id
  await admin.from('profiles').update({ onboarding_complete: true }).eq('id', state.seekerId)
  await admin.from('cv_profiles').upsert({ seeker_id: state.seekerId, skills: ['Excel'], experience_years: 2, talent_pool_visible: true }, { onConflict: 'seeker_id' })
})

after(async () => {
  for (const id of [state.id, state.seekerId]) if (id) await admin.auth.admin.deleteUser(id)
})

test('ny rekryterare är inte godkänd efter registreringen', async () => {
  assert.equal(await verified(), false)
})

test('annons från en ej godkänd rekryterare sparas som pausad, via API:t', async () => {
  const r = await api('POST', '/api/jobs/create', { title: `Testannons ${RUN}`, description: 'En testannons som ska sparas som pausad tills rekryteraren är godkänd av Rekryo.', skills_required: ['Excel'] })
  assert.equal(r.status, 200, r.text.slice(0, 200))
  assert.equal(r.json.job.status, 'paused')
  state.jobId = r.json.job.id
})

test('annons från en ej godkänd rekryterare kan inte publiceras direkt i databasen', async () => {
  const { data } = await state.db.from('jobs').update({ status: 'active' }).eq('id', state.jobId).select('status').single()
  assert.equal(data?.status ?? 'paused', 'paused')
  assert.equal(await jobStatus(), 'paused')
})

test('pausad annons syns inte för en anonym besökare', async () => {
  const anon = createClient(URL_, ANON, { auth: { persistSession: false } })
  const { data } = await anon.from('jobs').select('id').eq('id', state.jobId)
  assert.equal(data?.length ?? 0, 0)
})

test('ej godkänd rekryterare ser inte talangpoolen och kan inte kontakta kandidater', async () => {
  const page = await api('GET', '/recruiter/talent-pool')
  assert.ok(!page.text.includes(`Test Pool ${RUN}`), 'kandidaten syntes i talangpoolen')
  const invite = await api('POST', '/api/candidate-invites', { job_id: state.jobId, seeker_id: state.seekerId })
  assert.equal(invite.status, 403)
})

test('granskningen kräver en giltig signatur', async () => {
  const good = reviewParams(state.id)
  assert.equal(await review('approve', { exp: good.exp, sig: 'fel' }), 403)
  assert.equal(await review('approve', reviewParams(state.id, Date.now() - 1000)), 403, 'utgången länk godtogs')
  assert.equal(await review('approve', { ...good, id: state.seekerId }), 403, 'signaturen gällde en annan användare')
  // Sidan strömmas (global loading.tsx), så statuskoden kan bli 200 med 404-innehåll.
  // Det som spelar roll är att inget om rekryteraren visas.
  const page = await (await fetch(`${BASE}/admin/rekryterare/${state.id}?exp=${good.exp}&sig=fel`)).text()
  for (const secret of [EMAIL, `Test Granskning ${RUN}`, 'Godkänn rekryteraren']) assert.ok(!page.includes(secret), `sidan visade "${secret}" utan giltig signatur`)
  assert.equal(await verified(), false)
})

test('rekryteraren själv kan inte godkänna sig i databasen', async () => {
  await state.db.from('profiles').update({ recruiter_verified: true }).eq('id', state.id)
  assert.equal(await verified(), false)
})

test('godkännande publicerar den pausade annonsen, och indragning pausar den igen', async () => {
  const page = await fetch(`${BASE}/admin/rekryterare/${state.id}?${new URLSearchParams(reviewParams(state.id))}`)
  assert.equal(page.status, 200)
  assert.ok((await page.text()).includes('Väntar på godkännande'))

  assert.equal(await review('approve', reviewParams(state.id)), 303)
  assert.equal(await verified(), true)
  assert.equal(await jobStatus(), 'active')

  assert.equal(await review('revoke', reviewParams(state.id)), 303)
  assert.equal(await verified(), false)
  assert.equal(await jobStatus(), 'paused')
})

test('anmälan av en annons tas emot, och ogiltig anmälan nekas', async () => {
  // Gränsen är fem anmälningar per IP och timme; tidigare körningar får inte påverka testet
  await admin.from('rate_limits').delete().like('key', 'job-report:%')
  assert.equal((await api('POST', '/api/jobs/report', { job_id: state.jobId, reason: 'Testanmälan från säkerhetstestet' }, '')).status, 200)
  assert.equal((await api('POST', '/api/jobs/report', { job_id: state.jobId, reason: 'x' }, '')).status, 400)
  assert.equal((await api('POST', '/api/jobs/report', { job_id: '00000000-0000-0000-0000-000000000000', reason: 'Finns inte' }, '')).status, 404)
})
