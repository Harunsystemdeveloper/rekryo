# Säkerhetsgranskning (GDPR art. 32)

Genomförd 2026-12-10 mot koden och mot produktionsdatabasen med tillfälliga testkonton, som
raderades efter varje körning.

## Kritiska fynd

| # | Fynd | Påverkan | Åtgärd | Status |
|---|---|---|---|---|
| S1 | Migration 0024 gällde inte i produktionsdatabasen. En inloggad jobbsökare kunde via REST-API:t sätta `user_type = 'recruiter'` och `recruiter_verified = true` på sin profil, och därefter se talangpoolen och bjuda in kandidater. Jobbsökare kunde också skapa annonser och kandidatanteckningar direkt | Rollbyte och åtkomst till talangpoolen | 0031 kör om 0024 och lägger en trigger som stoppar rollbyten oberoende av kolumnbehörigheter | Åtgärdat: 0031 körd i produktion 2026-12-10 och verifierad med kontrollfrågan och test 16–17. Ingen riktig användare hade utnyttjat det (databasen hade en jobbsökare och inga rekryterare) |
| S2 | En rekryterare som justerat en AI-poäng kunde inte radera sitt konto ("Database error deleting user"): flera ON DELETE SET NULL träffade samma loggrad | Rätten till radering fungerade inte | 0033 nollställer referenserna före raderingen | Åtgärdat: 0033 körd 2026-12-10, verifierad med test 28 |

Eftersom 0024 saknades bör projektägaren kontrollera att **alla** migrationer 0001–0034 är körda.
Testerna nedan täcker de viktigaste, men inte varje migration.

## Behörighetstester

`npm run test:security` (tests/security/access-control.test.mjs), 30 tester. Varje nekande test har
en positiv kontroll, så att ett tomt svar inte räknas som skydd av misstag.

**Resultat 2026-12-10 efter att migrationerna 0029–0034 körts: 30 av 30 godkända.** Alla
testkonton raderades efteråt (kontrollerat: 0 kvar).

Före migrationerna: 22 godkända, 8 underkända, alla förklarade av migrationer som inte körts:

- 16, 17, 23: rollbyte, annonser och anteckningar från jobbsökare (S1, kräver 0031)
- 24: samtyckeslogg (kräver 0034; själva synligheten i talangpoolen godkändes)
- 25, 26: beslutslogg och granskningsbegäran (kräver 0030)
- 27: separata poäng (kräver 0032)
- 28: kontoradering för rekryterare (S2, kräver 0033)

Godkänt, bland annat:
- En rekryterare på ett annat företag når inte kandidatens ansökan, profil, CV-data, CV-fil,
  AI-loggar eller demografi, varken direkt i databasen eller via API:t.
- Id-manipulation i API-anrop nekas för statusändring, poängändring, CV-fil, anteckningar,
  intervjubedömningar, intervjubokning, annonsändring, matchning, rättviseanalys,
  AI-sammanfattning och inbjudningar.
- En jobbsökare når inte en annan jobbsökares ansökan eller CV, och kan inte ändra, radera eller
  begära granskning av den.
- Jobbsökare kan inte ändra sin matchpoäng, AI-fälten i sin CV-profil eller gå med i talangpoolen
  förbi API:t, och kan inte skriva i AI-beslutsloggen.
- Kandidaten kan bara bekräfta eller avboka en intervju.
- Lagringen nekar html-filer som CV och filer i någon annans mapp.
- Exporten innehåller bara den egna användarens uppgifter.
- Anonyma besökare når inga personuppgifter (rekryterarprofiler är publika med avsikt).
- Rate limiting stoppar det 21:a anropet per timme.

## Övriga kontroller

| Område | Resultat |
|---|---|
| Lösenord | Hanteras av Supabase Auth, som enligt Supabases dokumentation sparar bcrypt-hashar. Minst 8 tecken. Skydd mot läckta lösenord kräver Supabase Pro (ej aktiverat) |
| Nycklar | Service role-nyckeln och AI-nycklar används bara i serverkod; ingen förekomst i klientkomponenter. Bara anon-nyckel och URL är publika |
| Säkerhetshuvuden | HSTS, CSP, X-Frame-Options DENY, nosniff, Referrer-Policy verifierade live på rekryo.com. CSP tillåter `unsafe-inline` för skript, vilket försvagar skyddet mot XSS |
| CV-filer | Privat bucket, max 10 MB, PDF och text (0018), sökväg låst till egen mapp, signerade länkar på 60 sekunder efter behörighetskontroll. Text läses ut lokalt; filen körs aldrig |
| Rate limiting | Alla AI-routes, registrering, inbjudningar, statusändringar, granskningsbegäran. Ansökan saknar egen gräns men är unik per jobb |
| Loggar | Serverloggar innehåller felmeddelanden, inte CV-text, kontaktuppgifter eller nycklar. AI-loggen sparar inte hela CV:t |
| Injektion | Databasanrop via Supabase-klienten (parametriserade). Användartext till AI märks som data |
| CSRF | API:t tar JSON och kräver Supabase-sessionens cookie (SameSite=Lax). Ingen separat CSRF-token |

## Rekommendationer som inte är genomförda

- Ta bort `unsafe-inline` ur CSP med nonce (kräver ändringar i Next-konfigurationen).
- Aktivera skydd mot läckta lösenord (Supabase Pro).
- Kör `npm run test:security` efter varje migration och före varje lansering.
- Automatisk kontroll att alla migrationer är körda, t.ex. en migrationstabell.
