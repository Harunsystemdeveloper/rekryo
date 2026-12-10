# AI-förordningen: krav som gäller 10 december 2026

Senast uppdaterat: 2026-12-10. Förordning (EU) 2024/1689, ändrad genom förordning (EU) 2026/1744.

## Klassificering

Rekryos matchning, rangordning, kompetensgap och kandidatsammanfattningar används för att bedöma
och välja ut personer i en anställningsprocess. Det omfattas sannolikt av bilaga III punkt 4 a
(högrisk). Rekryo är **leverantör** av systemet. Rekryterare som använder det är **tillhandahållare**
(deployers). Skyldigheterna för högrisksystem i bilaga III gäller från 2 december 2027 och har inte
implementerats här; se AI_ACT_FUTURE_REQUIREMENTS.md.

Karriärcoachen är ett AI-system som interagerar med personer (art. 50).

## Artikel 4: AI-kunnighet

Gäller sedan 2 februari 2025. Leverantörer och tillhandahållare ska vidta åtgärder för att den
personal och andra som hanterar AI-systemen har tillräcklig AI-kunnighet.

| Grupp | Åtgärd | Status |
|---|---|---|
| Projektägaren | Läsa detta dokument, DPIA.md och biastestet; följa upp vid ändrad modell | Underlaget finns. Genomförd utbildning ska dokumenteras med datum |
| Utvecklare av AI-funktionerna | Samma, samt `src/lib/ai/` och evalerna i `tests/ai/` | Underlaget finns |
| Rekryterare | Riktlinjerna på /guidelines (del av villkoren), poängförklaringen vid varje poäng, och utbildningsunderlaget nedan | Riktlinjer och förklaringar finns. Att rekryterare faktiskt tagit del av dem kontrolleras inte |

### Utbildningsunderlag

**Hur Rekryos AI fungerar.** AI:n läser ut kompetenser ur CV:t och skriver en sammanfattning utan
namn och känsliga uppgifter. Vid en ansökan jämförs kompetenser, erfarenhet och sammanfattning med
annonsens krav. De 28 sökande med störst kompetensöverlapp bedöms av AI:n, en i taget; övriga får en
poäng som bara bygger på överlappet.

**Hur poängen ska tolkas.** Poängen (0–100) säger hur väl underlaget matchar annonsen, inte hur bra
personen är. Läs alltid motiveringen och CV:t. En poäng under ett visst värde är aldrig ett skäl i
sig att avslå.

**Begränsningar.** AI:n ser bara CV:t och annonsen. Den vet inget om personlighet eller motivation,
kan missa en kompetens som beskrivs med andra ord, och kan bedöma fel. Sökande utanför de 28 kan
vara underskattade.

**Risk för diskriminering.** Modellen kan ha snedvridningar som inte syns i ett enskilt fall.
Namn och känsliga uppgifter skickas inte, men språk och erfarenhetsår kan indirekt hänga ihop med
ursprung och ålder. Använd rättviseanalysen och var uppmärksam på mönster.

**Mänsklig kontroll.** Rekryteraren fattar varje beslut och kan justera poängen med motivering.
Justeringen och AI:ns poäng sparas båda. Om en kandidat begär mänsklig granskning ska ansökan gås
igenom utan att utgå från AI-poängen.

## Artikel 5: förbjudna AI-användningar

Gäller sedan 2 februari 2025. Granskning av koden 2026-12-10:

| Förbud | Finns i Rekryo? | Grund för bedömningen |
|---|---|---|
| Manipulativa eller vilseledande tekniker (5.1 a) | Nej | Coachen ger råd på begäran; ingen dold påverkan. Prompterna har granskats |
| Utnyttjande av sårbarheter (5.1 b) | Nej | – |
| Social poängsättning (5.1 c) | Nej | Poängen gäller matchning mot en annons, inte en generell bedömning av personen, och används inte i andra sammanhang |
| Riskbedömning av brott (5.1 d) | Nej | – |
| Ansiktsdatabaser (5.1 e) | Nej | – |
| Känsloigenkänning på arbetsplatsen (5.1 f) | Nej | Ingen video, röst eller bild analyseras. Profilbilder skickas aldrig till AI:n |
| Biometrisk kategorisering (5.1 g) | Nej | Ingen biometri behandlas. CV-PDF:er läses ut som text lokalt; foton i CV:n skickas inte till AI:n |
| Inferens av känsliga egenskaper | Nej, motverkas aktivt | AI:n är instruerad att inte dra slutsatser om hälsa, ursprung, religion, politik, fackligt medlemskap eller sexuell läggning (eval godkänd 4/4) |
| Biometrisk fjärridentifiering i realtid (5.1 h) | Nej | – |

Ska granskas om när nya AI-funktioner läggs till, särskilt om bild, röst eller video tillkommer.

## Artikel 50: transparens

Gäller sedan 2 augusti 2026. Karriärcoachen presenteras som AI i gränssnittet och policyn.
Kontaktmeddelanden som rekryterare skickar kan vara skrivna med AI, vilket policyn anger.
**Ej verifierat:** att varje AI-skrivet meddelande märks som AI-genererat för mottagaren. Se
MANUAL_ACTIONS_REQUIRED.md.
