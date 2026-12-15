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

export async function POST(req: Request) {
  const ip = clientIp(req)
  // Per IP-adress, och en grupp på samma nätverk delar adress. Demon kräver ingen
  // inloggning, så gränsen skyddar också mot att någon kör upp AI-kostnaden.
  if (!(await rateLimit(`demo:${ip}`, 30, 60 * 60 * 1000))) {
    return NextResponse.json({ error: 'För många försök. Prova igen om en timme.' }, { status: 429 })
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

Svara ENDAST med giltig JSON:
{
  "score": <0-100>,
  "matching": ["kompetens som matchar"],
  "missing": ["kompetens som saknas"],
  "verdict": "<En mening på svenska om matchningen>"
}`,
      }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : ''
    const result = resultSchema.parse(JSON.parse(text.replace(/```json\n?|\n?```/g, '').trim()))
    return NextResponse.json({ ...result, inferred_requirements: inferRequirements })
  } catch {
    return NextResponse.json({ error: 'Analys misslyckades. Försök igen.' }, { status: 500 })
  }
}
