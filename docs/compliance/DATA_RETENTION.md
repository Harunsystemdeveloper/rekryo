# Lagringstider och radering

Senast uppdaterat: 2026-12-10.

## Gällande regler (implementerade)

| Uppgift | Lagringstid | Hur den raderas | Verifierat |
|---|---|---|---|
| Konto, profil | Tills kontot raderas | `/api/gdpr/delete` raderar auth-användaren; profilen och allt som refererar till den följer med (cascade) | Ja, med testkonton |
| CV-fil | Tills CV:t eller kontot raderas | `/api/cv` (byte eller borttagning) och `/api/gdpr/delete` tar bort filerna i lagringen | Ja |
| Utläst CV-text, AI-uppgifter | Som CV-filen | Nollställs i `/api/cv`, raderas med kontot | Ja |
| Ansökningar | Tills ansökan återkallas eller kontot (jobbsökarens eller rekryterarens) raderas | Cascade | Ja |
| Beslutslogg för ansökningar (0030) | Som ansökan | Cascade | Kräver 0030 |
| Meddelanden, notiser, preferenser, bevakningar | Tills kontot raderas | Cascade | Ja |
| AI-beslutslogg | Tills den registrerade raderar kontot | Cascade på subject_user_id. Referenser till en raderad rekryterare nollställs (0033) | Rekryterarradering kräver 0033 |
| Samtyckeslogg (0034) | Tills kontot raderas | Cascade | Kräver 0034 |
| Demografiska uppgifter | Tills samtycket återkallas eller kontot raderas | `/api/fairness/consent` DELETE, cascade | Ja |
| Räknare för rate limiting | Ett dygn | Cron-jobbet gallrar dagligen; raderas direkt vid kontoradering | Ja |
| Karriärcoachens konversation | Inte hos Rekryo | Bara i webbläsaren, rensas vid utloggning och radering | Ja (kod); webbläsartest återstår |
| Lokal lagring i webbläsaren | Som ovan | `clearPersonalLocalData()` | Kod |

## Ansvarsfördelning vid radering

När en rekryterare raderar sitt konto raderas också hens annonser och alla ansökningar till dem.
Ansökningarna är jobbsökarnas uppgifter, men rekryteraren kan vara personuppgiftsansvarig för sin
egen rekrytering. Om rekryteraren har en skyldighet att spara rekryteringsunderlag (till exempel för
att kunna bemöta ett diskrimineringsärende) kan den automatiska raderingen strida mot den.
**Beslut krävs** (MANUAL_ACTIONS_REQUIRED.md).

## Säkerhetskopior

Supabase och övriga leverantörer har egna säkerhetskopior och loggar. Raderade uppgifter kan finnas
kvar där tills de skrivs över. Hur länge är **ej verifierat** och beror på leverantörens plan.
Policyn beskriver detta utan att ange en tid.

## Saknas: beslut av projektägaren

1. **Gallring av ansökningar efter avslutad rekrytering.** I dag sparas ansökningar så länge båda
   kontona finns, även för stängda annonser. Förslag att ta ställning till: radera eller anonymisera
   ansökningar en viss tid efter att annonsen stängts. Tiden bör väga dataminimering mot behovet att
   kunna bemöta diskrimineringsanspråk; preskriptionstiden enligt diskrimineringslagen ska
   kontrolleras juridiskt innan en tid väljs.
2. **Inaktiva konton.** Ingen gallring finns. Förslag: påminnelse och radering efter en viss tids
   inaktivitet.
3. **Utläst CV-text.** Texten sparas i databasen utöver filen men används bara för analysen och för
   att fylla i jobbsökarens eget textfält. Att sluta spara den, och rensa befintliga texter, minskar
   mängden känsliga uppgifter, men påverkar befintliga användares data och kräver beslut.
4. **AI-beslutslogg efter kontoradering.** Från 2 december 2027 kan en loggskyldighet på minst sex
   månader gälla (AI-förordningen art. 19 och 26.6). Se AI_ACT_FUTURE_REQUIREMENTS.md.
