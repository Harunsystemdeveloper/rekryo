# Sammanfattning av ändringar 2026-12-10

## Commits

| Commit | Innehåll |
|---|---|
| feat(jobs): Kräv godkänd rekryterare för publicering | 0029, meddelanden i annonsformulären, banner |
| feat(ai): Lägg till Bedrock EU som valbar AI-leverantör | `src/lib/ai/client.ts`, SDK 0.137, bedrock-sdk 0.36, policy och sidfot följer `AI_PROVIDER` |
| feat(applications): Logga statusbeslut och låt kandidater begära mänsklig granskning | 0030, `/api/applications/request-review`, knapp, export |
| fix(match): Bedöm alla AI-bedömda kandidater med samma modell | Haiku-nivån borttagen ur matchningen |
| fix(security): Hindra användare från att byta roll eller godkänna sig själva | 0031, `tests/security/` |
| fix(match): Håll isär AI:ns poäng och rekryterarens justering | 0032, override-score, matchning, UI |
| fix(gdpr): Gör det möjligt för rekryterare att radera sitt konto | 0033 |
| fix(ai): Håll känsliga personuppgifter utanför CV-analysen | Prompt, `tests/ai/cv-sensitive-data.eval.mjs`, uppmaning vid uppladdning |
| feat(gdpr): Logga lämnade och återkallade samtycken | 0034, `src/lib/consent-log.ts`, export |
| fix(ai): Skicka inte användarens namn till karriärcoachen | career-coach |
| test(security): Verifiera att rate limiting stoppar upprepade anrop | test |
| feat(gdpr): Visa rätten till begränsning, invändning och mänsklig granskning | Integritet & GDPR |
| docs(privacy): Beskriv känsliga uppgifter, samtyckeslogg och justerade poäng | Integritetspolicyn |
| docs(compliance): ... | Dessa dokument |

## Databasmigrationer (körda i produktion 2026-12-10)

| Migration | Ändring | Bakåtkompatibel |
|---|---|---|
| 0029 | Trigger: annonser från ej godkända rekryterare pausas; befintliga sådana pausas | Ja. Påverkar befintliga annonser (inga fanns) |
| 0030 | Tabell `application_decision_log`, trigger på statusändringar | Ja |
| 0031 | Kör om 0024, trigger mot rollbyten | Ja. Servern och SQL-editorn kan fortfarande ändra roller |
| 0032 | Kolumn `applications.ai_match_score`, fylls från loggen för befintliga justeringar | Ja. Koden läser med `select('*')` och tål att kolumnen saknas |
| 0033 | Trigger före radering i `auth.users` | Ja |
| 0034 | Tabell `consent_events` | Ja. Loggfel stoppar inte själva samtyckesändringen |

Körda i nummerordning i Supabase SQL Editor. Kontrollfrågan gav förväntat resultat: inga
kolumnbehörigheter för roll och godkännande, 2 policyer, 4 triggers, båda tabellerna finns.

## Tester

| Test | Kommando | Resultat 2026-12-10 |
|---|---|---|
| Behörighet, id-manipulation, samtycke, radering, rate limiting (30 tester, riktig databas) | `npm run test:security` | 30 av 30 godkända efter migrationerna (före: 22 av 30) |
| Känsliga uppgifter i CV-analysen (4 fall, riktiga AI-anrop) | `npm run eval:cv-sensitive` | 4 av 4 godkända |
| Typkontroll | `npx tsc --noEmit` | Inga fel |
| Lint | `npm run lint` på ändrade filer | Inga fel |

Inte testat automatiskt: registrering och inloggning via formuläret (testat manuellt tidigare
2026-12-10), CV-uppladdning via gränssnittet, coachens rensning i webbläsaren, Bedrock.

## Ändrade filer i urval

`src/lib/ai/client.ts`, `src/lib/ai/claude.ts`, `src/lib/consent-log.ts`,
`src/app/api/ai/match-candidates/route.ts`, `src/app/api/ai/career-coach/route.ts`,
`src/app/api/applications/{request-review,override-score}/route.ts`,
`src/app/api/{talent-pool/visibility,fairness/consent,gdpr/export}/route.ts`,
`src/components/seeker/request-review-button.tsx`, `src/components/recruiter/candidates-client.tsx`,
`src/components/settings/privacy-settings-client.tsx`, `src/app/privacy/page.tsx`,
`supabase/migrations/0029–0034`, `tests/`.
