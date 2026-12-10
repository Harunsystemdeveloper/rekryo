# GDPR-granskning av Rekryo

Genomförd 2026-12-10 mot koden, produktionsdatabasen (med tillfälliga testkonton) och den publika
webbplatsen. Inte en juridisk granskning, och ingen certifiering. Rekryo är inte garanterat
GDPR-förenligt; se kvarstående risker och MANUAL_ACTIONS_REQUIRED.md.

## Översikt över systemet

Next.js 16 på Vercel (funktioner i Dublin), Supabase (databas, inloggning, filer) i Irland,
AI via Anthropic (USA) eller Amazon Bedrock (EU, valbart), e-post via Resend, annonser från
Arbetsförmedlingens öppna API. Personuppgifter samlas in vid registrering, i profil och CV, vid
ansökan, i meddelanden, i samtycken och i loggar. Se RECORD_OF_PROCESSING.md och
DATA_PROCESSORS.md för var de lagras och vart de skickas.

## Brister och åtgärder

| # | Område | Brist | Åtgärd | Status |
|---|---|---|---|---|
| 1 | Art. 32 | Jobbsökare kunde göra sig till godkänd rekryterare (0024 inte körd i produktion) | 0031 | Åtgärdat och testat |
| 2 | Art. 17 | Rekryterare som justerat en poäng kunde inte radera kontot | 0033 | Åtgärdat och testat |
| 3 | Art. 22 | Justerad poäng såg ut som AI:ns och skrevs över vid ny matchning; fel ursprungspoäng loggades vid andra justeringen | 0032, ändrad matchning och UI | Åtgärdat och testat |
| 4 | Art. 22 | Statusbeslut loggades inte; kandidaten kunde inte begära mänsklig granskning | 0030, knapp och route | Åtgärdat och testat |
| 5 | Art. 9 | CV-analysen skyddade bara sammanfattningen och inte alla särskilda kategorier | Utvidgad instruktion för alla fält, eval, uppmaning vid uppladdning | Genomfört, eval 4/4 |
| 6 | Art. 7.1 | Samtycken loggades inte; återkallelse raderade tidpunkten | 0034, consent_events, i exporten | Åtgärdat och testat |
| 7 | Art. 5.1 c | Karriärcoachen fick användarens namn | Namnet tas bort | Genomfört |
| 8 | Art. 18, 21 | Begränsning och invändning saknades i Integritet & GDPR | Nya kort med begäran till kontaktadressen | Genomfört |
| 9 | Art. 13 | Lösenord beskrevs som "krypterade" | Rättat till "envägshash" | Genomfört |
| 10 | Art. 44 | AI-anropen går till USA | Bedrock EU som valbar leverantör, policyn följer inställningen | Kod klar; kräver AWS |
| 11 | Art. 5 | Ansökningar till olika modeller fick olika poäng | Samma modell för alla AI-bedömda | Genomfört |
| 12 | Art. 32 | Annonser kunde publiceras av vem som helst | 0029 kräver godkänd rekryterare; sedan 2026-12-10 godkänns rekryterare automatiskt vid registrering (projektägarens beslut) | Kvarstående risk, se DPIA |
| 13 | Art. 5.1 e | Ingen gallring av ansökningar eller inaktiva konton | – | Beslut krävs |
| 14 | Art. 13 | Personuppgiftsansvarig med namn | `OPERATOR_NAME` i Vercel | Åtgärdat (verifierat live) |
| 15 | Art. 9 | Rättslig grund för känsliga uppgifter i CV:n saknas | – | Juridisk bedömning |
| 16 | Art. 26/28 | Ansvarsfördelning med rekryterarna oklar | – | Juridisk bedömning |
| 17 | Art. 28 | Leverantörsavtal ej verifierade | – | Projektägaren |

## Granskade områden utan anmärkning

- **Talangpoolen:** avstängd från början, separat aktivt val, kan återkallas, profilen försvinner
  direkt för rekryterare och inbjudningar nekas (testat). Inga kontaktuppgifter eller CV-fil visas.
- **Demografi:** frivillig, används bara i rättviseanalysen, aldrig i matchning eller av AI:n
  (kontrollerat i koden), grupper under 5 döljs helt.
- **Art. 22 i koden:** inga automatiska avslag, inga poängfilter, alla sökande visas, rekryteraren
  ser CV:t. Om rangordningen i praktiken påverkar besluten så mycket att art. 22 ändå gäller kan
  inte avgöras tekniskt och kräver juridisk bedömning; mänsklig kontroll tar inte automatiskt bort
  den frågan.
- **Export:** innehåller bara egna uppgifter (testat), inklusive AI-logg, beslutslogg och
  samtyckeshistorik.
- **Radering:** omfattar konto, profil, filer, CV-uppgifter, ansökningar, meddelanden, notiser,
  preferenser, bevakningar, AI-logg och räknare (testat tidigare 2026-12-10, och nu även för
  rekryterare efter 0033).
- **AI-anrop:** sker bara på servern. Namn skickas inte vid matchning, CV-sammanfattningen tvättas
  från namn, och demografi skickas aldrig. CV-analysen får hela CV-texten, vilket behövs för att
  läsa ut kompetenserna.

## Kvarstående risker

Se DPIA.md punkt 16. Kort: lagring utan gallring, känsliga uppgifter i sparad CV-text,
tredjelandsöverföring med Anthropic, icke verifierade avtal, art. 22 i praktiken, och att
skydden i databasen bara gäller när migrationerna faktiskt körts.
