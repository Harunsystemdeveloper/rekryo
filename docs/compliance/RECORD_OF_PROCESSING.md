# Register över behandlingar (GDPR art. 30)

Utkast. Uppdateras när tjänsten ändras. Senast uppdaterat: 2026-12-10.

**Personuppgiftsansvarig:** den privatperson som anges i integritetspolicyn (`OPERATOR_NAME`),
Sverige. Kontakt: adressen i policyn (`CONTACT_EMAIL`, annars inforekryo@gmail.com).
**Dataskyddsombud:** inget utsett. Om det krävs är inte bedömt; se MANUAL_ACTIONS_REQUIRED.md.

Rättsliga grunder markerade **[JURIDISK BEDÖMNING]** är förslag som inte har granskats juridiskt.
Ingen rättslig grund i tabellen ska läsas som fastställd förrän den granskats.

## Behandlingsmatris

| # | Behandling | Personuppgiftskategori | Ändamål | Rättslig grund | Ansvarig | Biträden | Lagringstid | Mottagare | Tredjeland |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Konto och inloggning | E-post, lösenordshash, namn, roll, tid för godkända villkor | Ge tillgång till tjänsten | Avtal (6.1 b) | Rekryo | Supabase | Tills kontot raderas | – | Nej (Supabase EU) |
| 2 | Profil | Profilbild, rubrik, ort, presentation, webbplats | Visa vem man är för motparten | Avtal (6.1 b) | Rekryo | Supabase | Tills kontot raderas | Rekryterare med koppling (ansökan, konversation, talangpool) | Nej |
| 3 | CV-analys | CV-fil, utläst CV-text, kompetenser, erfarenhet, utbildning, språk, AI-sammanfattning. Kan oavsiktligt innehålla känsliga uppgifter (art. 9) | Ta fram kompetenser för matchning | Avtal (6.1 b) för vanliga uppgifter. **Art. 9-grund saknas** för känsliga uppgifter som användaren själv lägger i CV:t **[JURIDISK BEDÖMNING]** | Rekryo | Supabase, AI-leverantör | Tills CV:t eller kontot raderas | AI-leverantör | Ja med Anthropic (USA), nej med Bedrock EU |
| 4 | Matchning och rangordning | Kompetenser, erfarenhet, anonymiserad sammanfattning, poäng, motivering, kompetensgap | Ge rekryteraren ett förklarat underlag | Avtal (6.1 b) med jobbsökaren **[JURIDISK BEDÖMNING]**: profilering, se DPIA och art. 22-avsnittet i GDPR_AUDIT.md | Rekryo, möjligen gemensamt med rekryteraren **[JURIDISK BEDÖMNING]** | AI-leverantör | Tills ansökan eller kontot raderas | Rekryteraren för jobbet | Som 3 |
| 5 | Ansökningar | Telefon, personligt brev, tillgänglighet, löneanspråk, status | Förmedla ansökan | Avtal (6.1 b) | Rekryo för förmedlingen, rekryteraren för sitt urval **[JURIDISK BEDÖMNING]** | Supabase, Resend (notismejl) | Tills ansökan eller kontot raderas. **Ingen gallring efter avslutad rekrytering** (beslut krävs, se DATA_RETENTION.md) | Rekryteraren | Resend: se DATA_PROCESSORS.md |
| 6 | Beslutslogg för ansökningar (0030) | Statusändringar med aktör, tid och poäng, begäran om mänsklig granskning | Spårbarhet, visa att beslut fattats av människa | Berättigat intresse (6.1 f) **[JURIDISK BEDÖMNING]** | Rekryo | Supabase | Som ansökan (raderas med ansökan eller konto) | Kandidaten, rekryteraren för jobbet | Nej |
| 7 | Talangpool | Profil och CV-uppgifter enligt policyns punkt 5, aldrig CV-fil eller kontaktuppgifter | Låta rekryterare hitta kandidater | Samtycke (6.1 a), loggas i consent_events (0034) | Rekryo | Supabase | Tills samtycket återkallas | Manuellt godkända rekryterare | Nej |
| 8 | Rekryterarens arbete | Anteckningar, intervjubokningar, intervjubedömningar | Stödja rekryteringen | Rekryteraren ansvarar för innehållet; Rekryos roll är biträde eller gemensamt ansvar **[JURIDISK BEDÖMNING]** | Rekryteraren | Supabase | Tills kontot raderas | Rekryteraren, kandidaten via export | Nej |
| 9 | Meddelanden och notiser | Meddelandeinnehåll, notiser | Kommunikation i tjänsten | Avtal (6.1 b) | Rekryo | Supabase, Resend | Tills kontot raderas | Motparten | Resend |
| 10 | Rättviseanalys | Kön, födelseår | Upptäcka systematisk snedvridning | Samtycke (6.1 a), loggas (0034). Uppgifterna är inte känsliga enligt art. 9, men används för att upptäcka diskriminering | Rekryo | Supabase | Tills samtycket återkallas | Rekryteraren ser bara grupper om minst 5 | Nej |
| 11 | AI-beslutslogg | Beslutstyp, poäng, kompetenser in och ut, sammanfattning, modell, leverantör och region, mänsklig justering | Spårbarhet (AI-förordningen art. 12) | Berättigat intresse (6.1 f) **[JURIDISK BEDÖMNING]** | Rekryo | Supabase | Tills kontot raderas | Den registrerade, rekryteraren som utlöste beslutet | Nej |
| 12 | Karriärcoach | Det användaren skriver, rubrik, ort, presentation, CV-uppgifter, preferenser, ansökningar. Vid CV-granskning (t.ex. ATS) även CV-texten med e-post och telefon borttagna. Inte namn | Ge råd | Avtal (6.1 b) | Rekryo | AI-leverantör | Sparas inte hos Rekryo, bara i webbläsaren, rensas vid utloggning och radering. Hos AI-leverantören: se DATA_PROCESSORS.md | AI-leverantör | Som 3 |
| 13 | Jobbevakningar och preferenser | Roller, orter, lön, arbetsform, skickade jobb | Mejla nya jobb | Avtal (6.1 b) | Rekryo | Supabase, Resend, AI-leverantör | Tills bevakningen eller kontot raderas | – | Som 3 |
| 14 | Samtyckeslogg (0034) | Vilket samtycke, lämnat eller återkallat, version, tid | Visa samtycke (art. 7.1) | Rättslig förpliktelse (6.1 c) i förening med art. 7.1 **[JURIDISK BEDÖMNING]** | Rekryo | Supabase | Tills kontot raderas | Den registrerade | Nej |
| 15 | Drift och säkerhet | IP-adress, tekniska loggar, räknare för anropsbegränsning | Skydda mot missbruk | Berättigat intresse (6.1 f) | Rekryo | Vercel, Supabase | Räknare: ett dygn, direkt vid kontoradering. Leverantörernas loggar: enligt deras loggtid (ej verifierad) | – | Vercel: se DATA_PROCESSORS.md |

Arbetsförmedlingens öppna jobbsök (JobTech) får bara sökord och ort från servern, inga
personuppgifter. Det är ingen personuppgiftsbehandling hos Arbetsförmedlingen för Rekryos räkning.

## Säkerhetsåtgärder (art. 32)

Se SECURITY_AUDIT.md. I korthet: HTTPS med HSTS och CSP (verifierat live), radnivåsäkerhet och
kolumnbehörigheter, AI-fält skrivs bara av servern, privat CV-lagring med kortlivade signerade
länkar, rate limiting, och behörighetstester i `tests/security/`.
