# Konsekvensbedömning avseende dataskydd (DPIA, GDPR art. 35)

Förenklat utkast för betaversionen. Ska göras om före öppen lansering, gärna med juridiskt stöd. Senast uppdaterat: 2026-12-10.

## 1. Varför en DPIA behövs

Rekryo använder AI för att bedöma och rangordna arbetssökande. Det är systematisk utvärdering av personliga aspekter (profilering) i ett sammanhang där resultatet kan påverka om någon får ett jobb. IMY:s förteckning över behandlingar som kräver konsekvensbedömning omfattar sådan behandling.

## 2. Beskrivning av behandlingen

- **Ändamål:** matcha jobbsökare mot jobb och ge rekryterare ett förklarat beslutsunderlag.
- **Flöde:** jobbsökaren laddar upp CV → texten läses ut → Claude (Anthropic) tar fram kompetenser och sammanfattning → vid ansökan jämförs kompetenser och sammanfattning med annonsen → poäng 0–100 med motivering och kompetensgap → rekryteraren beslutar.
- **Omfattning i beta:** ett fåtal inbjudna testare.
- **Registrerade:** arbetssökande (svagare part), rekryterare.

## 3. Nödvändighet och proportionalitet

- Rättslig grund: avtal för kärntjänsten, samtycke för talangpool och demografi.
- Dataminimering: namn skickas inte till AI:n vid matchning, AI-loggen sparar inte hela CV:t, demografi används bara på gruppnivå.
- Inga helt automatiserade beslut (art. 22): rekryteraren beslutar och kan justera poängen med motivering.
- Transparens: varje poäng kan förklaras, integritetspolicyn beskriver AI-användningen.

## 4. Risker för de registrerade

| Risk | Sannolikhet | Konsekvens | Åtgärd | Kvarstående risk |
|---|---|---|---|---|
| AI:n bedömer fel eller snedvridet (t.ex. efter kön, ålder, ursprung) | Medel | Hög | Namn skickas inte och tvättas ur sammanfattningen, rättviseanalys med 4/5-regeln, mänskligt beslut, förklaringar, biastest 2026-12-10 utan skillnader (se biastest-2026-12-10.md), riktlinjer för rekryterare | Låg–medel. Testet omfattar ett yrke; fler yrken behövs. |
| Olika poäng beroende på modell eller vilka kandidater som bedöms tillsammans | Låg | Medel | Sedan 2026-12-10 bedöms alla 28 AI-bedömda kandidater av samma modell, en per anrop; därefter bara överlapp, vilket förklaras i poängförklaringen och riktlinjerna | Låg–medel. Kandidater utanför de 28 kan underskattas. |
| Avslag utan spårbarhet eller möjlighet att invända | Låg | Hög | Varje statusändring loggas i databasen (0030) med vem, när och poäng; kandidaten kan begära mänsklig granskning, som loggas och notifierar rekryteraren | Låg |
| Kandidaten förstår inte hur poängen räknas | Medel | Medel | "Hur räknas poängen?", motivering per poäng | Låg |
| Falsk rekryterare samlar in CV:n eller lurar kandidater | Medel | Hög | Talangpoolen och utskick kräver manuellt godkänd rekryterare, villkor och varningstext, inga kontaktuppgifter i talangpoolen, e-postverifiering | Medel. Vem som helst kan fortfarande publicera annonser och ta emot ansökningar med telefonnummer. |
| Rekryterare avvisar på poängen utan egen granskning | Medel | Hög | Riktlinjer för rekryterare ingår i villkoren, poängändring kräver motivering och loggas | Medel. Efterlevnad kan inte kontrolleras tekniskt. |
| Obehörig åtkomst till CV:n | Låg | Hög | Privat lagring, signerade länkar, radnivåsäkerhet, verifierad med testkonton 2026-12-10 | Låg |
| Utpekande via rättviseanalysen | Låg | Hög | Grupper under fem personer visas inte alls, inte ens namn eller antal | Låg |
| Manipulation av AI via CV-text | Medel | Medel | Användartext märks som data, AI-svar valideras | Låg–medel |
| Överföring till USA | Hög med Anthropic, låg med Bedrock EU | Medel | Standardavtalsklausuler, Anthropic tränar inte på data och raderar inom 30 dagar. Med `AI_PROVIDER=bedrock` och EU-region körs AI-anropen inom EU och policyn visar det automatiskt | Medel med Anthropic, låg med Bedrock EU |
| Känsliga uppgifter i CV:t (hälsa, religion) | Medel | Hög | Villkoren ber användare att inte lägga in sådant | Medel |
| Minderåriga registrerar sig | Låg | Medel | Bekräftelse av 16 års ålder vid registrering | Låg |

## 5. Beslut

Behandlingen kan genomföras i en öppen beta när följande är på plats:

1. [x] Kontroll av rekryterare för talangpoolen, och möjlighet att anmäla dem (kontaktadress i policy och villkor).
2. [x] Biastest av matchningen (2026-12-10). Ska göras om vid ändrad prompt eller modell.
3. [ ] Godkända personuppgiftsbiträdesavtal med alla leverantörer (se registret).
4. [ ] Beslut om annonser från rekryterare som inte är godkända (se risken om falska rekryterare).
5. [ ] Juridisk granskning av policy, villkor och denna bedömning, gärna före eller kort efter lanseringen.

Bedömningen görs om när tjänsten ändras väsentligt och senast före 2 december 2027, då
AI-förordningens krav för högrisksystem enligt bilaga III börjar gälla (förordning (EU) 2026/1744).
