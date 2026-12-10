import Link from 'next/link'
import { Navbar } from '@/components/navbar'
import { Footer } from '@/components/footer'
import type { Metadata } from 'next'
import { PRIVACY_EMAIL } from '@/lib/site'

export const metadata: Metadata = { title: 'Riktlinjer för rekryterare' }

// Hur rekryterare ska använda AI-bedömningarna. Grunden för bruksanvisningen som
// AI-förordningen (art. 13 och 26) kräver för rekryterings-AI. Ingår i användarvillkoren
// punkt 6, så ändringar här är villkorsändringar.
export default function GuidelinesPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-3xl font-bold mb-6">Riktlinjer för rekryterare</h1>
        <div className="prose prose-sm dark:prose-invert max-w-none space-y-4">
          <p className="text-muted-foreground">Senast uppdaterade: 2026-12-10</p>
          <p>
            Rekryo tar fram matchningspoäng, kompetensgap och sammanfattningar med AI. AI-system som
            används i rekrytering räknas som högrisk enligt EU:s AI-förordning, eftersom de kan påverka
            om någon får ett jobb. Riktlinjerna beskriver hur du använder underlaget rätt. De ingår i{' '}
            <Link href="/terms">användarvillkoren</Link>.
          </p>

          <h2 className="text-xl font-semibold mt-8">1. Vad AI:n gör, och inte gör</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              AI:n jämför kandidatens kompetenser, erfarenhet och CV-sammanfattning med annonsens krav
              och ger ett poäng från 0 till 100 med en motivering och de krav som saknas.
            </li>
            <li>
              Kandidatens namn skickas inte till AI:n, och kön, ålder eller ursprung används inte i
              bedömningen.
            </li>
            <li>
              AI:n bedömer bara det som står i CV:t och annonsen. Den vet inget om personlighet,
              motivation eller annat som kommer fram i en intervju, och den kan ha fel, till exempel
              när en kompetens beskrivs med andra ord än i annonsen.
            </li>
            <li>
              Har en annons många sökande bedöms de 28 med störst kompetensöverlapp av AI:n, alla av
              samma modell. Övriga
              får ett poäng som bara bygger på hur väl kompetenslistorna överlappar, och kan därför
              underskattas. Gå igenom dem också.
            </li>
            <li>Poängen säger hur väl underlaget matchar annonsen, inte hur bra personen är.</li>
            <li>
              Begär en kandidat mänsklig granskning får du en notis. Gå då igenom ansökan själv, utan
              att utgå från AI-poängen. Varje statusändring du gör loggas.
            </li>
          </ul>

          <h2 className="text-xl font-semibold mt-8">2. Du fattar besluten</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              Avvisa aldrig en kandidat enbart på grund av poängen. Läs ansökan och CV:t innan du
              beslutar, särskilt för kandidater med lågt poäng.
            </li>
            <li>
              Gör du en annan bedömning än AI:n, ändra poängen och skriv en motivering. Både AI:ns
              poäng och din ändring sparas, så att besluten går att följa upp.
            </li>
            <li>
              Ser du att AI:n har fel, till exempel att den missat en kompetens som tydligt finns i
              CV:t, meddela oss på {PRIVACY_EMAIL} så att vi kan rätta det.
            </li>
          </ul>

          <h2 className="text-xl font-semibold mt-8">3. Rättvis rekrytering</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              Använd rättviseanalysen i rättvisevyn för att se om poäng eller urval skiljer sig mellan
              grupper. Den bygger på frivilliga uppgifter och visas bara för grupper med minst fem
              kandidater.
            </li>
            <li>
              Flaggar analysen en skillnad, gå igenom urvalet manuellt innan du går vidare. En skillnad
              betyder inte att urvalet är orättvist, men den ska kunna förklaras av kraven för tjänsten.
            </li>
            <li>Diskrimineringslagen gäller ditt beslut, även när du har använt AI:ns poäng som stöd.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-8">4. Kandidaternas uppgifter</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              Du är personuppgiftsansvarig för de uppgifter du tar emot och använder i din rekrytering.
              Använd dem bara för den rekrytering de gäller.
            </li>
            <li>
              Kontaktar du någon via talangpoolen, berätta vem du är, vilket företag du representerar
              och vilket jobb det gäller. Personen har inte själv sökt hos dig.
            </li>
            <li>
              Ett utkast som AI:n skriver till ett första meddelande är bara ett förslag. Läs och ändra
              det innan du skickar.
            </li>
            <li>
              Spara inte kandidatuppgifter utanför Rekryo längre än rekryteringen kräver, och berätta för
              kandidaten om du gör det.
            </li>
          </ul>

          <h2 className="text-xl font-semibold mt-8">5. Kandidatens rättigheter</h2>
          <p>
            Kandidaten har rätt att få veta att AI har använts och få en förklaring av sin bedömning.
            Rekryo visar det för kandidaten. Ber en kandidat dig om en förklaring eller om att en
            människa granskar bedömningen, svara på frågan och granska ansökan själv.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
