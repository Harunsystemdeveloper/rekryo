# Konsekvensbedömning avseende dataskydd (DPIA, GDPR art. 35)

Utkast, inte juridiskt granskat. Senast uppdaterat: 2026-12-10. Ska göras om vid väsentliga
ändringar, efter juridisk granskning och senast före 2 december 2027.

Bedömningen påstår inte att riskerna är undanröjda. Risker som inte kan bedömas utan mer
information är markerade **[KAN EJ BEDÖMAS]**.

## 1. Beskrivning av behandlingen

Rekryo är en webbtjänst där jobbsökare laddar upp CV och söker jobb, och rekryterare publicerar
annonser och tar emot ansökningar. AI (Claude) läser ut kompetenser ur CV:n, bedömer hur väl en
sökande matchar en annons (0–100 med motivering och kompetensgap), föreslår intervjufrågor, skriver
utkast till kontaktmeddelanden och driver en karriärcoach för jobbsökare. Rekryteraren fattar alla
beslut om ansökningar.

Flöde: CV (PDF) → text läses ut lokalt → AI tar fram kompetenser och en anonymiserad
sammanfattning, instruerad att utelämna känsliga uppgifter → vid ansökan förfiltreras sökande på
kompetensöverlapp, de 28 bästa bedöms av samma AI-modell, en i taget → rekryteraren ser poäng,
motivering och själva CV:t och beslutar → varje statusändring loggas → kandidaten ser poäng och
motivering och kan begära mänsklig granskning.

Omfattning: betaversion, öppen för allmänheten via planerad lansering. Vid bedömningen fanns en
registrerad användare.

## 2. Ändamål

Matcha jobbsökare mot jobb och ge rekryterare ett förklarat beslutsunderlag; låta jobbsökare synas
för rekryterare om de vill (talangpool); upptäcka systematisk snedvridning (rättviseanalys).

## 3. Personuppgiftskategorier

Kontouppgifter, profil, CV-fil och CV-text, AI-härledda CV-uppgifter, ansökningar (telefon,
personligt brev, löneanspråk), poäng och motiveringar, meddelanden, frivilliga uppgifter om kön och
födelseår, loggar. CV:n kan innehålla känsliga uppgifter enligt art. 9 som användaren själv lagt in.

## 4. Registrerade

Arbetssökande (i underläge gentemot arbetsgivare) och rekryterare.

## 5. Rättsliga grunder

Se RECORD_OF_PROCESSING.md. Avtal för kärntjänsten, samtycke för talangpool och demografi,
berättigat intresse för loggar och säkerhet. Öppna frågor: art. 9-grund för känsliga uppgifter i
CV:n, ansvarsfördelning med rekryterarna (art. 26 eller 28), och om matchningen faller under art. 22.

## 6. Datakällor

Den registrerade själv (formulär, CV), rekryterare (annonser, anteckningar, bedömningar), AI-modellen
(härledda uppgifter), Arbetsförmedlingens öppna annonser (inga personuppgifter).

## 7. AI-användning

Modeller: Claude Sonnet 4.6 för CV-analys, matchning, kompetensgap, intervjufrågor och coach;
Claude Haiku 4.5 för enklare uppgifter (kompetensnormalisering, externa jobb). Leverantör väljs
med `AI_PROVIDER`: Anthropic (USA) eller Amazon Bedrock (EU-region). Varje AI-bedömning loggas med
modell, leverantör och region. Biastest 2026-12-10 (biastest-2026-12-10.md) och test av känsliga
uppgifter (`npm run eval:cv-sensitive`, 4 av 4 godkända 2026-12-10).

## 8. Mottagare och leverantörer

Rekryterare med koppling till kandidaten; leverantörer enligt DATA_PROCESSORS.md.

## 9. Tredjelandsöverföringar

Med Anthropic skickas CV-text och anonymiserade CV-uppgifter till USA. Med Bedrock EU sker
AI-bearbetningen i EU. Vercel, Supabase och Resend är amerikanska företag. Mekanism och avtal är
inte verifierade, se DATA_PROCESSORS.md. **[KAN EJ BEDÖMAS]** innan avtalen kontrollerats.

## 10–14. Risker

| Risk | Sannolikhet | Konsekvens | Åtgärder | Kvarstående |
|---|---|---|---|---|
| **10. Risker för kandidater i allmänhet:** uppgifter sprids till fel rekryterare | Låg | Hög | Radnivåsäkerhet, 30 behörighetstester inklusive id-manipulation mellan företag | Låg. Hålet där en jobbsökare kunde göra sig till godkänd rekryterare är stängt (0031, körd och testad 2026-12-10) |
| **11. Diskriminering** via AI:n (kön, ålder, ursprung) | Medel | Hög | Namn skickas inte och tvättas bort, känsliga uppgifter utelämnas, samma modell för alla AI-bedömda, biastest, rättviseanalys med 4/5-regeln, riktlinjer | Medel. Biastestet omfattar ett yrke. Språk i CV:t kan indirekt avslöja ursprung och används i matchningen när yrket kräver det |
| **11b. Indirekt identifiering** i rättviseanalysen | Låg | Hög | Grupper under 5 döljs helt | Låg–medel. Upprepade analyser när nya sökande tillkommer kan i teorin avslöja en enskild persons grupp (differensattack). **[KAN EJ BEDÖMAS]** utan analys av verkliga flöden |
| **12. Felaktiga AI-bedömningar** | Medel | Hög | Motivering per poäng, rekryteraren ser CV:t, justering med motivering, justering skrivs inte över (0032), kandidaten kan begära granskning (0030) | Medel. Kandidater utanför de 28 får bara överlappspoäng och kan underskattas |
| **13. Obehörig åtkomst** | Låg | Hög | Se SECURITY_AUDIT.md | Låg. 30 av 30 behörighetstester godkända 2026-12-10 |
| **14. Automatiserade beslut** | Medel | Hög | Inga automatiska avslag eller poängfilter; listan visar alla sökande; varje statusändring loggas med människa som aktör; kandidaten kan begära granskning | Medel. Rangordningen styr i praktiken vilka rekryteraren läser först. Om det gör beslutet "enbart automatiserat" i art. 22:s mening är **[KAN EJ BEDÖMAS]** utan juridisk analys av hur rekryterare faktiskt arbetar |
| Känsliga uppgifter i CV:n (art. 9) | Medel | Hög | Uppmaning vid uppladdning, AI instruerad att utelämna, eval godkänd | Medel. CV-texten med eventuella känsliga uppgifter sparas och skickas till AI-leverantören; rättslig grund saknas |
| Falska rekryterare | Medel | Hög | Sedan 2026-12-10 godkänns rekryterare automatiskt (projektägarens beslut, för att kunna testa utan manuellt arbete). Kvar: e-postverifiering, talangpoolen visar aldrig CV-text, CV-fil eller kontaktuppgifter (test 30), varningstext i policyn, och godkännandet kan dras in per konto (0028, 0029) | **Medel–hög.** En falsk rekryterare kan publicera en annons och få CV och telefonnummer från dem som söker. Bör omprövas före öppen lansering, t.ex. manuell kontroll eller krav på företagsdomän |
| Kontoradering misslyckas för rekryterare | Hög (inträffar vid varje justerad poäng) | Medel | Rättat i 0033 | Låg (0033 körd och testad) |
| Lagring utan gallring | Hög | Medel | – | **Hög**. Ansökningar sparas utan tidsgräns (DATA_RETENTION.md) |
| Manipulation av AI via CV-text | Medel | Medel | Användartext märks som data, AI-svar valideras | Låg–medel |
| Minderåriga | Låg | Medel | 16-årsbekräftelse | Låg |

## 15. Riskminimerande åtgärder genomförda 2026-12-10

Se IMPLEMENTATION_SUMMARY.md.

## 16. Kvarvarande risker

Höga: lagring utan gallring.
Medel: diskriminering (begränsat test), art. 22 i praktiken, känsliga uppgifter i CV-text,
tredjelandsöverföring med Anthropic, icke verifierade leverantörsavtal.

## 17. Förhandssamråd med IMY (art. 36)

Förhandssamråd krävs om DPIA:n visar att behandlingen skulle leda till hög risk som inte kan
begränsas. **Bedömning: kan inte avgöras ännu.** Om de höga riskerna ovan åtgärdas (migrationerna
körs, gallringsregel beslutas) och leverantörsavtalen verifieras, bedöms kvarstående risker som
medel, vilket inte kräver förhandssamråd. Om gallring inte införs, eller om art. 9-frågan inte kan
lösas, bör juridiskt stöd avgöra om samråd behövs. Beslutet tas av projektägaren.
