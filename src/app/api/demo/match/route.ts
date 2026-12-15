import { NextResponse } from 'next/server'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { z } from 'zod'
import { ai, model } from '@/lib/ai/client'


// Publik route utan inloggning — hårda gränser så att den inte kan användas för att skicka
// stora mängder godtycklig text till Claude på vår bekostnad.
const skill = z.string().trim().min(1).max(60)
const schema = z.object({
  job_title: z.string().trim().min(2).max(100),
  // Tomt eller utelämnat: AI:n tar själv fram typiska krav för yrket (jobbsökarens demo,
  // där man skriver valfri jobbtitel)
  job_skills: z.array(skill).max(15).default([]),
  candidate_skills: z.array(skill).min(1).max(15),
})

// AI:ns svar kontrolleras innan det skickas vidare till webbläsaren
const resultSchema = z.object({
  score: z.number().min(0).max(100).transform(Math.round),
  matching: z.array(z.string().max(80)).max(15),
  missing: z.array(z.string().max(80)).max(15),
  verdict: z.string().max(400),
})

// Avstånd mellan två strängar i antal ändrade tecken, för att känna igen ett krav även när
// AI:n stavat det lite annorlunda
function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return row[b.length]
}

// Användarens egna krav ska visas med användarens stavning, och varje krav i exakt en lista.
// AI:ns svar mappas därför tillbaka till de angivna kraven; det som inte kan mappas räknas
// som saknat.
function reconcile(requirements: string[], matching: string[]) {
  const norm = (x: string) => x.toLowerCase().trim()
  const met = new Set<string>()
  for (const item of matching) {
    let best: string | null = null
    let bestDist = Infinity
    for (const r of requirements) {
      const d = editDistance(norm(item), norm(r))
      if (d < bestDist) { bestDist = d; best = r }
    }
    if (best && bestDist <= Math.max(2, Math.floor(best.length / 4))) met.add(best)
  }
  return {
    matching: requirements.filter(r => met.has(r)),
    missing: requirements.filter(r => !met.has(r)),
  }
}

// Krav som AI:n tagit fram får bara innehålla latinska bokstäver (inklusive å, ä, ö, é osv.),
// siffror och vanliga skiljetecken
const LATIN = /^[\p{Script=Latin}\d\s.,&/()+#-]+$/u

// Kan ändras med DEMO_DAILY_CAP i Vercel
const DEMO_DAILY_CAP = Number(process.env.DEMO_DAILY_CAP) || 500

export async function POST(req: Request) {
  const ip = clientIp(req)
  // Per IP-adress, och en grupp på samma nätverk delar adress. Demon kräver ingen
  // inloggning, så gränsen skyddar också mot att någon kör upp AI-kostnaden.
  if (!(await rateLimit(`demo:${ip}`, 30, 60 * 60 * 1000))) {
    return NextResponse.json({ error: 'För många försök. Prova igen om en timme.' }, { status: 429 })
  }
  // Totalt tak per dygn för alla besökare tillsammans. Gränsen per IP räcker inte mot den som
  // byter adress; taket sätter en övre gräns för vad demon kan kosta.
  if (!(await rateLimit('demo:global', DEMO_DAILY_CAP, 24 * 60 * 60 * 1000))) {
    return NextResponse.json({ error: 'Demon är tillfälligt överbelastad. Skapa ett gratis konto, eller prova igen i morgon.' }, { status: 429 })
  }

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Fyll i alla fält (max 15 kompetenser à 60 tecken).' }, { status: 400 })
  }
  const { job_title, job_skills, candidate_skills } = parsed.data
  const inferRequirements = job_skills.length === 0

  const requirementsBlock = inferRequirements
    ? `Inga krav är angivna. Ta själv fram 4–6 typiska krav (kompetenser) för yrket "${job_title}" på den svenska arbetsmarknaden, och bedöm kandidaten mot dem. Ge varje krav ett kort namn, högst tre ord, utan parenteser. Alla krav du tar fram ska stå i antingen "matching" eller "missing".`
    : `Jobbkrav (kompetenser): ${job_skills.join(', ')}`

  try {
    const message = await ai().messages.create({
      model: model('haiku'),
      max_tokens: 400,
      messages: [{
        role: 'user',
        content: `Du är ett professionellt AI-rekryteringsverktyg som hanterar ALLA branscher — vård, ekonomi, juridik, IT, pedagogik, handel, bygg, kreativa yrken m.fl. Analysera matchningen mellan en kandidat och ett jobb.

VIKTIGT: Om jobbtitel, jobbkrav eller kompetenser är nonsens, slumpmässiga tecken eller inte är riktiga yrkeskompetenser — returnera score 0 och förklara i verdict att inmatningen inte är giltig.

Jobb: ${job_title}
${requirementsBlock}
Kandidatens kompetenser: ${candidate_skills.join(', ')}

"matching" och "missing" innehåller BARA jobbets krav, med kravets namn så som det står ovan. Varje krav står i exakt en av listorna. Kandidatens kompetenser som inte motsvarar något krav ska inte stå i någon av listorna, men får nämnas i verdict. Ett krav räknas som uppfyllt om kandidaten har samma eller en tydligt likvärdig kompetens.

Svara ENDAST med giltig JSON:
{
  "score": <0-100>,
  "matching": ["jobbkrav som kandidaten uppfyller"],
  "missing": ["jobbkrav som kandidaten saknar"],
  "verdict": "<En mening på svenska om matchningen>"
}`,
      }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : ''
    const result = resultSchema.parse(JSON.parse(text.replace(/```json\n?|\n?```/g, '').trim()))
    const lists = inferRequirements
      ? { matching: result.matching.filter(x => LATIN.test(x)), missing: result.missing.filter(x => LATIN.test(x)) }
      : reconcile(job_skills, result.matching)
    return NextResponse.json({ ...result, ...lists, inferred_requirements: inferRequirements })
  } catch {
    return NextResponse.json({ error: 'Analys misslyckades. Försök igen.' }, { status: 500 })
  }
}
