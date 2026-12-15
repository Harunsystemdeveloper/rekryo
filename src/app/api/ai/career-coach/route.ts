import Anthropic from '@anthropic-ai/sdk'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { rateLimit } from '@/lib/rate-limit'
import { z } from 'zod'
import { findJobs, loadPreferences, type JobCard, type Preferences } from '@/lib/job-search'
import { getAd } from '@/lib/jobtech'
import { ai, model } from '@/lib/ai/client'


// Klienten skickar historiken själv, så den måste begränsas: bara vanliga textmeddelanden
// (inga påhittade tool-anrop/-resultat), rimlig längd per meddelande och en övre gräns för
// hela historiken — annars kan en enda användare skicka enorma prompts 30 gånger i timmen.
const MAX_HISTORY = 20
const inputSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().min(1).max(8000),
  })).min(1).max(100),
})

// Kontaktuppgifter behövs inte för råd om CV:t och skickas inte till AI:n
function maskContactDetails(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[e-post]')
    .replace(/(\+46|0)[\d\s-]{7,14}\d/g, '[telefon]')
}

const tools: Anthropic.Tool[] = [
  {
    name: 'get_my_cv_text',
    description: 'Hämtar texten i användarens uppladdade CV, så som den lästs ut ur filen, med e-post och telefonnummer ersatta. Använd BARA när användaren ber om en granskning av själva CV:t, till exempel ATS-anpassning eller hur det är skrivet. Layout, tabeller och bilder syns inte i texten.',
    input_schema: { type: 'object' as const, properties: {}, required: [] },
  },
  {
    name: 'get_my_profile',
    description: 'Hämtar användarens profil och CV-data: kompetenser, erfarenhet, utbildning, sammanfattning.',
    input_schema: { type: 'object' as const, properties: {}, required: [] },
  },
  {
    name: 'get_active_jobs',
    description: 'Hämtar aktiva jobbannonser på plattformen. Använd när användaren frågar om jobb som passar dem. Filtrera på kompetenser när du redan vet vad användaren kan, för mer relevanta träffar.',
    input_schema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max antal jobb (default 15)' },
        skills: {
          type: 'array',
          items: { type: 'string' },
          description: 'Valfritt: matcha bara jobb som kräver minst en av dessa kompetenser',
        },
      },
      required: [],
    },
  },
  {
    name: 'get_job_details',
    description: 'Hämtar fullständiga detaljer om ett specifikt jobb inklusive beskrivning och krav.',
    input_schema: {
      type: 'object' as const,
      properties: {
        job_id: { type: 'string', description: 'Jobbets UUID' },
      },
      required: ['job_id'],
    },
  },
  {
    name: 'search_jobs',
    description: 'Söker jobb åt användaren i Rekryos egna annonser och i Arbetsförmedlingens Platsbanken, och bedömer dem mot användarens CV. Resultatet visas för användaren som klickbara jobbkort direkt i chatten. Använd när användaren vill hitta jobb, se vad som finns eller jämföra alternativ. Utan query används användarens titel och kompetenser.',
    input_schema: {
      type: 'object' as const,
      properties: {
        query: { type: 'string', description: 'Valfritt: yrke, roll eller kompetens att söka på, t.ex. "frontendutvecklare"' },
        location: { type: 'string', description: 'Valfritt: ort, t.ex. "Göteborg"' },
      },
      required: [],
    },
  },
  {
    name: 'update_preferences',
    description: 'Sparar användarens jobbpreferenser: orter, roller, lägsta lön (kr/mån) och arbetsform. Använd BARA när användaren uttryckligen anger eller ändrar en preferens, t.ex. "jag vill bara jobba i Göteborg" eller "minst 45 000 i lön". Ange bara de fält som ändras; ett fält som anges ersätter det tidigare värdet. Preferenserna används sedan av search_jobs och jobbevakningar.',
    input_schema: {
      type: 'object' as const,
      properties: {
        locations: { type: 'array', items: { type: 'string' }, description: 'Orter, t.ex. ["Göteborg"]. Tom lista tar bort ortkravet.' },
        roles: { type: 'array', items: { type: 'string' }, description: 'Roller eller yrken, t.ex. ["frontendutvecklare"]' },
        min_salary: { type: ['number', 'null'], description: 'Lägsta månadslön i kronor, null tar bort kravet' },
        work_types: { type: 'array', items: { type: 'string', enum: ['remote', 'hybrid', 'on-site'] }, description: 'Arbetsformer: remote (distans), hybrid, on-site (på plats)' },
      },
      required: [],
    },
  },
  {
    name: 'propose_job_alert',
    description: 'Föreslår en jobbevakning: en återkommande koll som mejlar användaren nya jobb som matchar profilen. Bevakningen skapas INTE av verktyget; användaren ser ett kort och bekräftar själv. Använd när användaren ber om regelbundna uppdateringar, eller erbjud det en gång efter ett jobbsök. Utan query och location används användarens sparade preferenser vid varje utskick.',
    input_schema: {
      type: 'object' as const,
      properties: {
        weekday: { type: 'number', description: 'Veckodag 1-7, där 1 = måndag och 7 = söndag. Standard 1.' },
        query: { type: 'string', description: 'Valfritt: roll eller kompetens, t.ex. "frontendutvecklare"' },
        location: { type: 'string', description: 'Valfritt: ort, t.ex. "Göteborg"' },
      },
      required: [],
    },
  },
  {
    name: 'get_external_job',
    description: 'Hämtar hela annonstexten för ett jobb från Arbetsförmedlingen (kort med id som börjar med "af:"). Använd för följdfrågor om arbetsuppgifter, krav, villkor eller arbetsgivare.',
    input_schema: {
      type: 'object' as const,
      properties: {
        id: { type: 'string', description: 'Kortets id, t.ex. "af:31807260"' },
      },
      required: ['id'],
    },
  },
  {
    name: 'get_my_applications',
    description: 'Hämtar användarens ansökningar med matchningspoäng och status.',
    input_schema: { type: 'object' as const, properties: {}, required: [] },
  },
  {
    name: 'get_skill_gap_analysis',
    description: 'Räknar ut exakt vilka av jobbets krav användaren redan har och vilka som saknas, samt en matchningsprocent. Använd alltid detta verktyg istället för att gissa när användaren frågar om ett specifikt jobb passar dem eller vad de saknar — det ger exakta siffror, inte uppskattningar.',
    input_schema: {
      type: 'object' as const,
      properties: {
        job_id: { type: 'string', description: 'Jobbets UUID' },
      },
      required: ['job_id'],
    },
  },
]

// Friendly Swedish status labels shown in the UI while a tool runs
export const TOOL_LABELS: Record<string, string> = {
  get_my_cv_text: 'Läser ditt CV',
  get_my_profile: 'Läser din profil',
  get_active_jobs: 'Söker bland aktiva jobb',
  get_job_details: 'Hämtar jobbdetaljer',
  get_my_applications: 'Hämtar dina ansökningar',
  get_skill_gap_analysis: 'Räknar ut kompetensgap',
  search_jobs: 'Söker jobb och bedömer dem mot din profil',
  get_external_job: 'Läser annonsen',
  update_preferences: 'Sparar dina preferenser',
  propose_job_alert: 'Förbereder en jobbevakning',
}

export interface AlertProposal { weekday: number; query: string | null; location: string | null }

type ToolResult = { content: string; cards?: JobCard[]; preferences?: Preferences; alertProposal?: AlertProposal }

const WORK_TYPES = ['remote', 'hybrid', 'on-site'] as const

// Modellstyrd indata till preferenserna: rensade, korta listor och rimliga värden
function cleanList(v: unknown, max: number): string[] | undefined {
  if (!Array.isArray(v)) return undefined
  return [...new Set(v.filter((x): x is string => typeof x === 'string').map(x => x.trim().slice(0, 60)).filter(Boolean))].slice(0, max)
}

function normalizeSkill(s: string) {
  return s.toLowerCase().trim()
}

async function executeTool(
  name: string,
  input: Record<string, unknown>,
  admin: ReturnType<typeof createAdminClient>,
  userId: string,
): Promise<ToolResult> {
  // Modellstyrda värden: korta, rena strängar
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
  try {
    switch (name) {
      case 'search_jobs': {
        const { cards, candidateHasCv } = await findJobs(admin, userId, {
          query: str(input.query, 100) || undefined,
          location: str(input.location, 60) || undefined,
        })
        // Modellen får en kort sammanfattning; kandidaten ser korten
        return {
          cards,
          content: JSON.stringify({
            shown_to_user_as_cards: cards.length,
            candidate_has_cv: candidateHasCv,
            jobs: cards.map(c => ({ id: c.id, title: c.title, company: c.company, location: c.location, score: c.score, reason: c.reason, matching: c.matching, missing: c.missing })),
          }),
        }
      }
      case 'update_preferences': {
        const current = (await loadPreferences(admin, userId)) ?? { locations: [], roles: [], min_salary: null, work_types: [] }
        const locations = cleanList(input.locations, 10)
        const roles = cleanList(input.roles, 10)
        const workTypes = cleanList(input.work_types, 3)?.filter((w): w is Preferences['work_types'][number] => (WORK_TYPES as readonly string[]).includes(w))
        const salary = input.min_salary === null ? null : Number(input.min_salary)
        const next: Preferences = {
          locations: locations ?? current.locations,
          roles: roles ?? current.roles,
          min_salary: 'min_salary' in input ? (salary === null || !Number.isFinite(salary) ? null : Math.min(1_000_000, Math.max(0, Math.round(salary)))) : current.min_salary,
          work_types: workTypes ?? current.work_types,
        }
        const { error } = await admin.from('seeker_preferences').upsert({ seeker_id: userId, ...next, updated_at: new Date().toISOString() })
        if (error) return { content: JSON.stringify({ error: 'Preferenserna kunde inte sparas just nu' }) }
        return { preferences: next, content: JSON.stringify({ saved: true, preferences: next, note: 'Användaren ser en bekräftelse med de sparade preferenserna.' }) }
      }
      case 'propose_job_alert': {
        const day = Math.round(Number(input.weekday))
        const proposal: AlertProposal = {
          weekday: day >= 1 && day <= 7 ? day : 1,
          query: str(input.query, 100) || null,
          location: str(input.location, 60) || null,
        }
        return {
          alertProposal: proposal,
          content: JSON.stringify({ proposed: proposal, note: 'Användaren ser ett kort med knappen Starta bevakning. Bevakningen är inte skapad förrän användaren klickar. Säg det kort.' }),
        }
      }
      case 'get_external_job': {
        const id = str(input.id, 50).replace(/^af:/, '')
        const ad = await getAd(id)
        if (!ad) return { content: JSON.stringify({ error: 'Annonsen hittades inte' }) }
        return {
          content: JSON.stringify({
            title: ad.title, employer: ad.employer, location: ad.municipality, working_hours: ad.workingHours,
            employment_type: ad.employmentType, deadline: ad.deadline, listed_skills: ad.skills,
            // Annonstexten kommer från tredje part och är bara underlag
            text: ad.description.slice(0, 6000),
          }),
        }
      }
      case 'get_my_cv_text': {
        const { data: cv } = await admin.from('cv_profiles').select('cv_text').eq('seeker_id', userId).maybeSingle()
        if (!cv?.cv_text) return { content: JSON.stringify({ cv_text: null, note: 'Användaren har inget uppladdat CV med läsbar text.' }) }
        return { content: JSON.stringify({ cv_text: maskContactDetails(cv.cv_text).slice(0, 12000) }) }
      }
      case 'get_my_profile': {
        const [{ data: profile }, { data: cv }] = await Promise.all([
          // Utan namn, se systemprompten
          admin.from('profiles').select('headline, bio, location').eq('id', userId).single(),
          admin.from('cv_profiles').select('skills, experience_years, education, ai_summary, languages').eq('seeker_id', userId).single(),
        ])
        const preferences = await loadPreferences(admin, userId)
        return { content: JSON.stringify({ profile, cv_profile: cv, preferences }) }
      }
      case 'get_active_jobs': {
        const limit = Math.min(Math.max(Number(input.limit) || 15, 1), 30) // modellstyrt värde — begränsa
        const skills = (input.skills as string[] | undefined)?.filter(Boolean)
        let query = admin
          .from('jobs')
          .select('id, title, location, work_type, skills_required, salary_min, salary_max, currency, experience_level, description')
          .eq('status', 'active')
        if (skills && skills.length > 0) {
          query = query.overlaps('skills_required', skills)
        }
        const { data: jobs } = await query.order('created_at', { ascending: false }).limit(limit)
        return { content: JSON.stringify(jobs ?? []) }
      }
      case 'get_job_details': {
        // job_id kommer från modellen och kan styras via prompten. Admin-klienten kringgår
        // RLS, så begränsa uttryckligen till publicerade jobb och publika fält.
        const { data: job } = await admin
          .from('jobs')
          .select('id, title, description, requirements, skills_required, location, work_type, experience_level, salary_min, salary_max, currency, deadline')
          .eq('id', str(input.job_id, 60).replace(/^r:/, ''))
          .eq('status', 'active')
          .maybeSingle()
        return { content: JSON.stringify(job ?? { error: 'Jobbet hittades inte' }) }
      }
      case 'get_my_applications': {
        const { data: apps } = await admin
          .from('applications')
          .select('id, status, match_score, skill_gaps, ai_summary, created_at, job:jobs(id, title, location, skills_required)')
          .eq('seeker_id', userId)
          .order('created_at', { ascending: false })
        return { content: JSON.stringify(apps ?? []) }
      }
      case 'get_skill_gap_analysis': {
        const [{ data: cv }, { data: job }] = await Promise.all([
          admin.from('cv_profiles').select('skills').eq('seeker_id', userId).single(),
          admin.from('jobs').select('title, skills_required').eq('id', str(input.job_id, 60).replace(/^r:/, '')).eq('status', 'active').maybeSingle(),
        ])
        if (!job) return { content: JSON.stringify({ error: 'Jobbet hittades inte' }) }
        const mySkills = new Set((cv?.skills ?? []).map(normalizeSkill))
        const required: string[] = job.skills_required ?? []
        const matching = required.filter(r => mySkills.has(normalizeSkill(r)))
        const missing = required.filter(r => !mySkills.has(normalizeSkill(r)))
        const match_percentage = required.length ? Math.round((matching.length / required.length) * 100) : 100
        return { content: JSON.stringify({ job_title: job.title, matching, missing, match_percentage }) }
      }
      default:
        return { content: JSON.stringify({ error: 'Okänt verktyg' }) }
    }
  } catch {
    return { content: JSON.stringify({ error: 'Kunde inte hämta data' }) }
  }
}

function sseEncode(obj: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(obj)}\n\n`)
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!(await rateLimit(`career-coach:${user.id}`, 30))) {
    return NextResponse.json({ error: 'För många förfrågningar. Försök igen om en timme.' }, { status: 429 })
  }

  const parsedInput = inputSchema.safeParse(await request.json().catch(() => null))
  if (!parsedInput.success) {
    return NextResponse.json({ error: 'Ogiltiga meddelanden' }, { status: 400 })
  }
  // Behåll bara de senaste meddelandena, och se till att historiken börjar med ett
  // user-meddelande och slutar med ett (krav från API:t respektive för att få ett svar).
  let inputMessages = parsedInput.data.messages.slice(-MAX_HISTORY)
  while (inputMessages.length > 0 && inputMessages[0].role !== 'user') inputMessages = inputMessages.slice(1)
  if (inputMessages.length === 0 || inputMessages[inputMessages.length - 1].role !== 'user') {
    return NextResponse.json({ error: 'Ogiltiga meddelanden' }, { status: 400 })
  }

  const admin = createAdminClient()
  // Namnet skickas inte till AI:n: det behövs inte för råden (dataminimering, art. 5.1 c)
  const systemPrompt = `Du är Rekryos AI-karriärcoach — en personlig assistent för jobbsökare på den svenska arbetsmarknaden.

Du hjälper användaren med:
- Analysera deras CV och ge konkreta, handlingsbara förbättringstips
- Hitta passande jobb, i Rekryo och hos Arbetsförmedlingen, och svara på frågor om dem
- Skriva personliga brev och ansökningstextar anpassade till specifika jobb
- Förbereda för intervjuer med träningsfrågor och råd
- Förklara kompetensgap och ge råd om hur de kan fyllas (kurser, certifikat, erfarenhet)
- Tolka och förklara matchningspoäng

Du har tillgång till verktyg för att hämta användarens profil, aktiva jobb, ansökningar och exakta kompetensgap i realtid — använd dem proaktivt, och gissa aldrig data du kan hämta.

Jobbsök:
- När användaren vill hitta jobb, använd search_jobs. Jobben visas automatiskt som kort med titel, företag, ort, poäng och motivering. Upprepa INTE listan i texten. Skriv i stället 1–3 meningar: vad du sökte på, vilket jobb som sticker ut och varför, och erbjud att svara på frågor om något av dem.
- Följdfrågor om ett jobb: kort-id som börjar med "r:" är Rekryos egna annonser (använd get_job_details med delen efter "r:"), "af:" är Arbetsförmedlingens (använd get_external_job).
- Hitta aldrig på arbetsuppgifter, villkor eller fakta om arbetsgivaren som inte står i annonsen. Säg hellre att det inte framgår.
- Saknar användaren CV, säg att bedömningen blir säkrare med ett uppladdat CV.

Personalisering:
- Läs användarens profil, CV och sparade preferenser (get_my_profile) innan du föreslår jobb, och utgå från dem. Använd också ansökningarna: avslag och tidigare sökta roller säger något om vad som passar.
- När användaren anger en preferens (ort, roll, lön, arbetsform), spara den med update_preferences och bekräfta kort vad som sparades. Spara aldrig något användaren inte har sagt.
- Preferenserna går också att ändra på sidan Jobbpreferenser.

Jobbevakningar:
- Om användaren vill ha regelbundna uppdateringar, använd propose_job_alert. Efter ett jobbsök kan du erbjuda det en gång, men tjata inte.
- Bevakningen skapas först när användaren klickar i kortet. Säg aldrig att den är startad.
- Mejlet kommer den valda veckodagen och innehåller högst fem nya jobb som är bedömda mot profilen. Inget mejl skickas om inget nytt passar.

ATS-anpassning av CV:
- När användaren vill göra CV:t ATS-anpassat: hämta CV-texten med get_my_cv_text och profilen med get_my_profile. Har användaren sökt jobb eller nämnt ett, hämta annonsen för att jämföra nyckelord.
- Ge konkreta ändringar med före och efter där det går, utifrån det som faktiskt står i CV:t:
  - Struktur och standardrubriker som system känner igen: Profil, Arbetslivserfarenhet, Utbildning, Kompetenser, Språk, Certifikat.
  - Nyckelord: skriv kompetenser och jobbtitlar så som de står i annonser för rollen, både förkortning och utskrivet (t.ex. "Customer Relationship Management (CRM)").
  - Tydliga datum och titlar per anställning, enkel punktlista för arbetsuppgifter och resultat.
- Säg att du bara ser texten, inte layouten. Ge därför de allmänna formateringsråden som en checklista: undvik tabeller, flera spalter, textrutor, bilder, ikoner och diagram, lägg inte viktig information i sidhuvud eller sidfot, och spara som textbaserad PDF eller Word.
- Föreslå aldrig kompetenser eller erfarenheter som inte stöds av CV:t, och avråd från att fylla CV:t med nyckelord. Systemen gör CV:t sökbart; en människa läser det sedan.
- Lova aldrig att CV:t "går igenom" ett visst system.

Regler:
- Svara alltid på svenska
- Var konkret och handlingsinriktad — ge specifika råd, inte generella
- Använd markdown (rubriker med ##, punktlistor med -, **fetstil**) för att göra svaren lättlästa
- Referera till verkliga jobb och kompetenser från databasen när möjligt
- Om användaren frågar om ett specifikt jobb, hämta detaljerna med get_job_details
- Om användaren frågar hur väl de passar ett jobb eller vad de saknar, använd ALLTID get_skill_gap_analysis för exakta siffror istället för att uppskatta själv`

  let messages: Anthropic.MessageParam[] = inputMessages

  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        // Text från olika rundor hamnar i samma svarsbubbla. Utan en radbrytning emellan
        // klistrades meningarna ihop ("…matchningen!Nu ser jag…").
        let streamedText = false
        for (let round = 0; round < 6; round++) {
          const stream = ai().messages.stream({
            model: model('sonnet'),
            max_tokens: 4096,
            system: systemPrompt,
            tools,
            messages,
          })

          let roundStarted = false
          stream.on('text', (delta) => {
            if (!roundStarted && streamedText) controller.enqueue(sseEncode({ type: 'text', delta: '\n\n' }))
            roundStarted = true
            streamedText = true
            controller.enqueue(sseEncode({ type: 'text', delta }))
          })

          const message = await stream.finalMessage()

          if (message.stop_reason === 'tool_use') {
            const toolBlocks = message.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
            messages = [...messages, { role: 'assistant', content: message.content }]

            for (const tool of toolBlocks) {
              controller.enqueue(sseEncode({ type: 'tool_start', tool: tool.name, label: TOOL_LABELS[tool.name] ?? tool.name }))
            }

            const results = await Promise.all(
              toolBlocks.map(tool => executeTool(tool.name, tool.input as Record<string, unknown>, admin, user.id))
            )
            const toolResults: Anthropic.ToolResultBlockParam[] = toolBlocks.map((tool, i) => ({
              type: 'tool_result' as const,
              tool_use_id: tool.id,
              content: results[i].content,
            }))

            for (const tool of toolBlocks) {
              controller.enqueue(sseEncode({ type: 'tool_end', tool: tool.name }))
            }
            // Jobbkorten skickas till klienten som en egen händelse och visas i svaret
            for (const r of results) {
              if (r.cards?.length) controller.enqueue(sseEncode({ type: 'jobs', jobs: r.cards }))
              if (r.preferences) controller.enqueue(sseEncode({ type: 'preferences', preferences: r.preferences }))
              if (r.alertProposal) controller.enqueue(sseEncode({ type: 'alert_proposal', proposal: r.alertProposal }))
            }

            messages = [...messages, { role: 'user', content: toolResults }]
            continue
          }

          // end_turn (or any other terminal reason) — full text already streamed above
          controller.enqueue(sseEncode({ type: 'done' }))
          controller.close()
          return
        }

        controller.enqueue(sseEncode({ type: 'error', message: 'Svaret tog för många steg. Försök ställa en mer avgränsad fråga.' }))
        controller.close()
      } catch {
        controller.enqueue(sseEncode({ type: 'error', message: 'Något gick fel. Försök igen.' }))
        controller.close()
      }
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Content-Type-Options': 'nosniff',
      'X-Accel-Buffering': 'no',
    },
  })
}
