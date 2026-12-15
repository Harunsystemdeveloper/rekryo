import { Navbar } from '@/components/navbar'
import { Footer } from '@/components/footer'
import type { Metadata } from 'next'
import { OPERATOR_NAME, PRIVACY_EMAIL } from '@/lib/site'
import { AI_PROCESSED_IN_EU } from '@/lib/ai/client'

export const metadata: Metadata = { title: 'Integritetspolicy' }

// Texten ska spegla vad koden faktiskt gör. Ändras vilka uppgifter som sparas, vilka
// leverantörer som används eller hur AI:n används, ska policyn ändras samtidigt.
export default function PrivacyPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-3xl font-bold mb-6">Integritetspolicy</h1>
        <div className="prose prose-sm dark:prose-invert max-w-none space-y-4">
          <p className="text-muted-foreground">Senast uppdaterad: 2026-12-15</p>

          <h2 className="text-xl font-semibold mt-8">1. Vem som ansvarar för dina uppgifter</h2>
          <p>
            Rekryo drivs av <strong>{OPERATOR_NAME}</strong>, som är personuppgiftsansvarig för
            behandlingen av dina personuppgifter i tjänsten. Rekryo är för närvarande i en
            betaversion.
          </p>
          <p>
            Har du frågor om dina personuppgifter eller om hur AI används i tjänsten når du oss
            på <strong>{PRIVACY_EMAIL}</strong>. Vi besvarar förfrågningar så snart som möjligt
            och senast inom en månad.
          </p>
          <p>
            Policyn förklarar hur vi hanterar personuppgifter enligt dataskyddsförordningen
            (GDPR) och hur vi förhåller oss till EU:s förordning om artificiell intelligens
            (AI-förordningen), eftersom tjänsten använder AI för att bedöma och rangordna
            personer i en rekryteringsprocess.
          </p>

          <h2 className="text-xl font-semibold mt-8">2. Vilka uppgifter vi behandlar</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Konto:</strong> e-postadress, lösenord (sparas bara som en envägshash hos Supabase, aldrig i klartext), namn och vilken roll du har.</li>
            <li><strong>Profil:</strong> profilbild, rubrik, ort, kort presentation och webbplats, om du fyller i dem.</li>
            <li>
              <strong>CV (jobbsökare):</strong> den uppladdade filen, texten som läses ut ur den och det
              AI:n tar fram ur texten: kompetenser, antal års erfarenhet, utbildning, språk och en
              sammanfattning. Allt som står i ditt CV, till exempel namn och kontaktuppgifter,
              följer med i texten. Skriv därför inte in personnummer eller hälsouppgifter i CV:t.
            </li>
            <li>
              <strong>Känsliga uppgifter i CV:t:</strong> ett CV kan innehålla uppgifter om hälsa,
              etniskt ursprung, religion, politiska åsikter, fackligt medlemskap eller sexuell
              läggning (känsliga personuppgifter, GDPR art. 9). Vi behöver inte sådana uppgifter och
              ber dig att inte ta med dem. Skickar du ändå med dem finns de i CV-filen och den utlästa
              texten, och texten skickas till AI-leverantören för analysen. AI:n är instruerad att
              inte ta med sådana uppgifter i kompetenserna och sammanfattningen, och de används inte i
              matchningen. Det skyddet bygger på AI:ns instruktioner och kan inte garanteras helt.
            </li>
            <li>
              <strong>Ansökningar:</strong> vilket jobb du sökt, telefonnummer, personligt brev,
              tillgänglighet och löneanspråk, ansökans status, matchningspoäng, AI:ns motivering och
              kompetensgap.
            </li>
            <li><strong>Rekryterarens arbete:</strong> anteckningar, intervjubokningar och intervjubedömningar som en rekryterare gör om dig som kandidat.</li>
            <li><strong>Rekryterare:</strong> företagsprofil (namn, logotyp, beskrivning) och publicerade jobbannonser.</li>
            <li><strong>Meddelanden</strong> mellan jobbsökare och rekryterare, och notiser i tjänsten.</li>
            <li>
              <strong>Demografiska uppgifter (kön, födelseår):</strong> helt frivilliga och kräver ett eget
              samtycke. De används aldrig för att matcha eller bedöma dig, bara i den statistiska
              rättviseanalysen i punkt 8. Du kan ta bort dem när som helst.
            </li>
            <li><strong>AI-beslutsloggen:</strong> en logg över varje AI-bedömning som rör dig, se punkt 8.</li>
            <li>
              <strong>Jobbpreferenser och jobbevakningar:</strong> roller, orter, lägsta lön och
              arbetsform som du anger, och de bevakningar du startar. Vi sparar också vilka jobb en
              bevakning redan har mejlat, så att samma jobb inte skickas två gånger.
            </li>
            <li>
              <strong>Skydd mot missbruk:</strong> för att begränsa hur många anrop som görs sparar vi
              en räknare med din IP-adress (vid registrering och vissa anrop utan inloggning) eller
              ditt användar-id. Räknarna raderas automatiskt inom tre dygn, och direkt om du raderar kontot.
            </li>
          </ul>
          <p>
            Samtal med AI-karriärcoachen sparas bara i din egen webbläsare, inte hos oss, och tas bort
            därifrån när du loggar ut eller raderar kontot. Det du skriver
            skickas till AI-leverantören för att coachen ska kunna svara, och coachen hämtar då också
            din profil (rubrik, ort och presentation, inte ditt namn), dina CV-uppgifter, dina preferenser och dina
            ansökningar för att kunna ge råd utifrån din situation. Ber du coachen granska själva CV:t,
            till exempel göra det ATS-anpassat, hämtar den också texten i ditt CV. E-postadresser och
            telefonnummer tas bort ur texten innan den skickas.
          </p>
          <p>
            När coachen eller en bevakning söker jobb hos Arbetsförmedlingen skickas bara sökord och
            ort till deras öppna jobbsök, aldrig uppgifter om dig. Annonserna bedöms sedan mot ditt CV
            hos AI-leverantören, utan ditt namn.
          </p>

          <h2 className="text-xl font-semibold mt-8">3. Varför vi behandlar uppgifterna och med vilken rätt</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              <strong>För att leverera tjänsten du registrerat dig för</strong> (avtal, GDPR art. 6.1 b):
              ditt konto, CV-analysen, matchning mot jobb, ansökningar, meddelanden och mejl om ditt konto
              och dina ansökningar.
            </li>
            <li>
              <strong>Ditt samtycke</strong> (art. 6.1 a): att synas i talangpoolen och att lämna
              demografiska uppgifter. Du kan återkalla samtycket när som helst utan att det påverkar
              resten av tjänsten.
            </li>
            <li>
              <strong>Berättigat intresse</strong> (art. 6.1 f): att skydda tjänsten mot missbruk,
              begränsa antalet anrop och föra AI-beslutsloggen så att varje bedömning kan granskas i
              efterhand.
            </li>
          </ul>
          <p>
            Inga beslut som får rättsliga följder för dig fattas enbart automatiskt (art. 22). AI:n
            föreslår, och det är alltid en människa som beslutar. Varje statusändring på en ansökan
            loggas med vem som gjorde den och vilken matchpoäng ansökan hade då.
          </p>

          <h2 className="text-xl font-semibold mt-8">4. Vem som får se dina uppgifter</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              <strong>Rekryterare du söker jobb hos</strong> ser din profil, dina CV-uppgifter, din
              CV-fil, din ansökan och AI:ns bedömning. Rekryteraren blir då själv ansvarig för hur
              uppgifterna används i sin rekrytering.
            </li>
            <li>
              <strong>Rekryterare på Rekryo</strong> om du har valt att synas i talangpoolen, se
              punkt 5.
            </li>
            <li><strong>Den du har en konversation med</strong> ser dina meddelanden.</li>
            <li><strong>Våra leverantörer</strong> i punkt 6, som bara får behandla uppgifterna för vår räkning.</li>
          </ul>
          <p>Vi säljer aldrig dina uppgifter och använder dem inte för reklam.</p>
          <p>
            Under betan granskar vi varje rekryterarkonto manuellt innan rekryteraren får publicera
            annonser eller se talangpoolen. Granskningen minskar risken för falska annonser men kan
            inte garantera att varje annons är äkta. Om en rekryterare beter sig konstigt, till
            exempel ber om pengar, kontouppgifter eller känsliga uppgifter, sök inte jobbet och
            använd Anmäl annonsen på annonssidan eller kontakta oss på adressen i punkt 1, så
            stänger vi av kontot. En anmälan skickas till oss som mejl, med din e-postadress om du
            är inloggad.
          </p>

          <h2 className="text-xl font-semibold mt-8">5. Talangpoolen</h2>
          <p>
            Talangpoolen låter rekryterare hitta jobbsökare som inte själva har sökt deras jobb. Du
            syns där bara om du aktivt har slagit på det. Valet är avstängt från början och ändras
            under Inställningar → Integritet &amp; GDPR. Stänger du av det försvinner du ur
            talangpoolen direkt. Vi sparar när du slog på och stängde av valet, så att vi kan visa
            vad du samtyckt till. Meddelanden som en rekryterare redan skickat till dig finns kvar i
            konversationen tills någon av er raderar sitt konto.
          </p>
          <p>
            Talangpoolen visas för alla rekryterare som vi har godkänt, oavsett bransch. Slå bara på
            valet om du är bekväm med det. Rekryterarna ser namn, rubrik,
            ort, presentation, webbplats, kompetenser, erfarenhet, utbildning, språk och AI:ns
            sammanfattning av ditt CV. Själva CV-filen, ditt telefonnummer och din e-postadress visas
            aldrig där. Rekryterare kan skicka ett första meddelande till dig, och det kan vara skrivet
            med hjälp av AI.
          </p>

          <h2 className="text-xl font-semibold mt-8">6. Leverantörer och var uppgifterna lagras</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              <strong>Supabase</strong> lagrar databasen, inloggningen och uppladdade filer på servrar i
              Irland (EU).
            </li>
            {/* Texten följer AI_PROVIDER (src/lib/ai/client.ts), så att den alltid stämmer med var anropen körs */}
            {AI_PROCESSED_IN_EU ? (
              <li>
                <strong>Amazon Web Services</strong> (AWS, amerikanskt företag) kör AI-modellen Claude
                från Anthropic i tjänsten Amazon Bedrock, på servrar i EU. Modellen analyserar CV:n,
                beräknar matchningar, tar fram kompetensgap och intervjufrågor och driver karriärcoachen.
                Uppgifterna lämnar inte EU för AI-bearbetningen, sparas inte av Bedrock efter svaret,
                delas inte med Anthropic och används inte för att träna modeller.
              </li>
            ) : (
              <li>
                <strong>Anthropic</strong> (USA) tillhandahåller AI-modellen Claude som analyserar CV:n,
                beräknar matchningar, tar fram kompetensgap och intervjufrågor och driver karriärcoachen.
                Anthropic använder inte uppgifterna för att träna sina modeller och raderar dem normalt
                inom 30 dagar. Anrop som Anthropics säkerhetssystem flaggar för missbruk kan sparas
                längre.
              </li>
            )}
            <li><strong>Vercel</strong> (amerikanskt företag) driftar webbplatsen. Servern som hanterar dina uppgifter körs i Dublin (EU), medan sidornas statiska filer levereras från Vercels globala nätverk, från den server som ligger närmast dig. Vercel hanterar därför tekniska uppgifter som IP-adress i sina loggar.</li>
            <li><strong>Resend</strong> (amerikanskt företag) skickar mejl från tjänsten, till exempel bekräftelsemejl och notiser, från sin EU-region.</li>
          </ul>
          <p>
            {AI_PROCESSED_IN_EU
              ? 'Uppgifterna lagras och bearbetas i EU. Leverantörerna är amerikanska företag och kan i undantagsfall, till exempel vid support, komma åt uppgifter från USA. '
              : 'AI-bearbetningen sker i USA. '}
            När uppgifter förs över till USA sker det med stöd av EU-kommissionens
            standardavtalsklausuler i leverantörernas personuppgiftsbiträdesavtal, eller av
            EU–USA-ramverket för dataskydd när leverantören är ansluten till det.
          </p>

          <h2 className="text-xl font-semibold mt-8">7. Hur länge vi sparar uppgifterna</h2>
          <p>
            Uppgifterna sparas så länge du har ett konto. Raderar du kontot tas allt bort direkt: kontot,
            profilen, CV-filen och CV-uppgifterna, ansökningar, meddelanden, notiser, jobbpreferenser,
            jobbevakningar och AI-beslutsloggen. Raderar en rekryterare sitt konto försvinner också rekryterarens annonser
            och de ansökningar som kommit in till dem. Kopior kan finnas kvar en kort tid i
            leverantörernas säkerhetskopior och loggar innan de skrivs över.
          </p>
          <p>
            Tar du bort ditt CV raderas filen och allt som AI:n tagit fram ur det, men ansökningar du
            redan skickat ligger kvar hos rekryteraren tills du eller rekryteraren tar bort dem.
          </p>

          <h2 className="text-xl font-semibold mt-8">8. AI i tjänsten och AI-förordningen</h2>
          <p>
            AI-system som används för att rekrytera eller bedöma personer i en anställningsprocess
            räknas som högrisk enligt AI-förordningen (bilaga III). Det gäller matchningspoängen,
            kompetensgapen och kandidatsammanfattningarna i Rekryo. Rekryo är ett projekt under
            utveckling och har inte genomgått den bedömning av överensstämmelse som förordningen
            kräver för högrisksystem. Tjänsten är byggd efter förordningens principer, som beskrivs
            nedan.
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              <strong>Mänsklig kontroll (art. 14):</strong> poängen är alltid ett förslag. En
              rekryterare kan ändra den men måste då ange en motivering, och både AI:ns poäng och
              ändringen sparas. En ändrad poäng visas som justerad av rekryteraren, med AI:ns poäng
              bredvid, och skrivs inte över om matchningen körs igen.
            </li>
            <li>
              <strong>Loggning (art. 12):</strong> varje CV-analys, matchning, kompetensgapsanalys,
              kandidatsammanfattning och rättviseanalys loggas med vilken modell som användes, vilka
              kompetenser som gick in och kom ut och en läsbar sammanfattning. Loggen innehåller inte
              hela ditt CV. Statusändringar på ansökningar och begäranden om mänsklig granskning
              loggas också.
            </li>
            <li>
              <strong>Transparens (art. 13 och 50):</strong> det framgår alltid när AI har bedömt dig
              eller när du pratar med AI. Varje poäng går att få förklarad, och kompetensgapen visar
              vilka krav som räknades som uppfyllda och vilka som saknades.
            </li>
            <li>
              <strong>Ditt namn skickas inte till AI:n</strong> när du matchas mot ett jobb, så att
              namnet inte kan påverka poängen.
            </li>
            <li>
              <strong>Rättviseanalys:</strong> rekryterare kan se om poängen skiljer sig systematiskt
              mellan grupper, baserat på de frivilliga demografiska uppgifterna. Analysen visas bara på
              gruppnivå och bara när gruppen är tillräckligt stor för att ingen enskild person ska gå
              att peka ut.
            </li>
          </ul>

          <h2 className="text-xl font-semibold mt-8">9. Dina rättigheter</h2>
          <p>Du har rätt att:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>få veta vilka uppgifter vi har om dig och få en kopia (art. 15), inklusive din AI-beslutslogg</li>
            <li>få felaktiga uppgifter rättade (art. 16)</li>
            <li>få dina uppgifter raderade (art. 17)</li>
            <li>begära att behandlingen begränsas (art. 18)</li>
            <li>få ut dina uppgifter i ett maskinläsbart format (art. 20)</li>
            <li>invända mot behandling som bygger på berättigat intresse (art. 21)</li>
            <li>återkalla ett samtycke när som helst, utan att det påverkar behandlingen innan dess</li>
            <li>
              få en förklaring av hur en AI-bedömning av dig gjorts och begära att en människa granskar
              den. Det gör du med knappen Begär mänsklig granskning under Mina ansökningar, och
              rekryteraren får då en notis.
            </li>
          </ul>
          <p>
            Export och radering gör du själv direkt under Inställningar → Integritet &amp; GDPR. För
            övrigt kontaktar du oss på {PRIVACY_EMAIL}.
          </p>
          <p>
            Tycker du att vi hanterar dina uppgifter fel har du rätt att klaga hos
            Integritetsskyddsmyndigheten (IMY), imy.se.
          </p>

          <h2 className="text-xl font-semibold mt-8">10. Cookies</h2>
          <p>
            Vi använder bara de cookies som behövs för inloggningen. Inställningar som tema, att du
            stängt cookiemeddelandet och karriärcoachens samtal sparas lokalt i din webbläsare. Vi använder ingen
            spårning eller reklam. Läs mer i cookiepolicyn.
          </p>

          <h2 className="text-xl font-semibold mt-8">11. Ändringar</h2>
          <p>
            Policyn kan ändras när tjänsten utvecklas. Större ändringar meddelas i tjänsten eller via
            mejl innan de börjar gälla.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
