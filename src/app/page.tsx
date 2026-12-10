import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Navbar } from '@/components/navbar'
import { Footer } from '@/components/footer'
import { ParadoxStats } from '@/components/paradox-stats'
import { DemoMatcher } from '@/components/demo-matcher'
import { ScrollReveal } from '@/components/scroll-reveal'
import { MatchCardMockup } from '@/components/landing/match-card-mockup'
import { SectionHeader } from '@/components/landing/section-header'
import { DualViewMockup } from '@/components/landing/dual-view-mockup'
import { TrustSection } from '@/components/landing/trust-section'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ArrowRight, Check } from 'lucide-react'

const features = [
  {
    title: 'Läser ditt CV åt dig',
    description: 'Ladda upp CV:t en gång. Rekryo plockar ut kompetenser, erfarenhet och utbildning, så slipper du skriva samma sak i varje ansökan.',
  },
  {
    title: 'Ärliga matchningar',
    description: 'Varje jobb får ett poäng från 0 till 100 och en förklaring på vanlig svenska av varför.',
  },
  {
    title: 'Vad som saknas',
    description: 'Se vad som skiljer dig från drömjobbet och vad du kan göra för att komma närmare.',
  },
  {
    title: 'En lista du hinner läsa',
    description: 'Som rekryterare får du de sökande rangordnade med en kort sammanfattning, i stället för en hög med PDF:er.',
  },
  {
    title: 'Förberedd till intervjun',
    description: 'Öva på frågor som är troliga för just den rollen, utifrån annonsen och din bakgrund.',
  },
  {
    title: 'Dina uppgifter stannar i EU',
    description: 'Allt lagras i Irland och hanteras enligt GDPR. Du kan när som helst ladda ner allt eller radera kontot.',
  },
]


const steps = [
  { step: '1', title: 'Skapa konto', desc: 'Välj om du söker jobb eller anställer. Det tar under en minut och kostar ingenting.' },
  { step: '2', title: 'Ladda upp CV eller annons', desc: 'Rekryo läser igenom det och plockar ut det som spelar roll: kompetenser, erfarenhet och krav.' },
  { step: '3', title: 'Se hur väl det passar', desc: 'Ett poäng från 0 till 100, med en förklaring av vad som stämmer, vad som saknas och vad du kan göra åt det.' },
]

export default function HomePage() {
  return (
    <div className="landing flex min-h-screen flex-col bg-background">
      <Navbar />

      {/* ── Hero: text i en kolumn, sedan produkten i full bredd under ── */}
      <section className="px-6 pt-10 pb-6 sm:pt-16 lg:pb-8">
        <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:gap-16">
            <h1 className="max-w-3xl text-[2.6rem] font-medium leading-[1.04] tracking-[-0.025em] sm:text-6xl lg:text-[4.25rem]">
              Ett CV är mer än nyckelorden i det.
            </h1>
            <div className="lg:pb-2">
              <p className="mb-6 max-w-md text-[1.075rem] leading-[1.65] text-muted-foreground">
                Rekryo läser CV:t och annonsen ungefär som en erfaren rekryterare och säger hur
                väl de passar, och vad som fattas. Den som anställer ser samma bedömning och
                bestämmer själv.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <Button size="lg" asChild className="h-11 px-5">
                  <Link href="/register?roll=jobbsokare">Jag söker jobb</Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="h-11 px-5">
                  <Link href="/register?roll=rekryterare">Jag rekryterar</Link>
                </Button>
                <Link href="#demo" className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                  eller prova utan konto <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Problemet i två siffror, en från varje håll. Bara siffror med källa som redan
              finns på sidan: SCB via Realtid och Svenskt Näringslivs Rekryteringsenkät. */}
          <dl className="mt-10 grid border-y sm:grid-cols-2 lg:mt-12">
            <div className="flex gap-5 py-6 sm:pr-8">
              <dt className="w-20 flex-shrink-0 text-[2.25rem] font-medium leading-none tracking-[-0.02em] tabular-nums">86%</dt>
              <dd>
                <p className="text-[15px] leading-relaxed text-body">
                  av dem som tog högskoleexamen 2022 var förankrade på arbetsmarknaden sex månader
                  senare. Andelen har sjunkit sedan dess.
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  SCB, via{' '}
                  <a
                    href="https://www.realtid.se/karriar-ledarskap/nyutexaminerade-har-svart-att-fa-jobb-varden-trotsar-trenden/"
                    className="underline underline-offset-4 hover:text-foreground"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Realtid
                  </a>
                </p>
              </dd>
            </div>
            <div className="flex gap-5 border-t py-6 sm:border-l sm:border-t-0 sm:pl-8">
              <dt className="w-20 flex-shrink-0 text-[2.25rem] font-medium leading-none tracking-[-0.02em] tabular-nums">25%</dt>
              <dd>
                <p className="text-[15px] leading-relaxed text-body">
                  av alla rekryteringsförsök misslyckas helt. Var fjärde tjänst förblir otillsatt.
                </p>
                <p className="mt-2 text-xs text-muted-foreground">Svenskt Näringsliv, Rekryteringsenkäten 2025/2026</p>
              </dd>
            </div>
          </dl>

          <div className="mt-10 lg:mt-12">
            <MatchCardMockup />
          </div>

          <p className="mt-8 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Uppgifterna lagras i EU och varje AI-bedömning loggas. Vid matchningen får AI:n
            kompetenser och erfarenhet, aldrig namnet, och det är alltid en människa som fattar
            beslutet.{' '}
            <Link href="#fortroende" className="text-foreground underline-offset-4 hover:underline">Så fungerar det</Link>
          </p>
        </div>
      </section>

      {/* ── Paradoxen: samma problem sett från två håll ── */}
      <section id="problemet" className="scroll-mt-20 px-6 pt-10 pb-6 lg:pt-12 lg:pb-6">
        <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
          <SectionHeader
            eyebrow="Varför vi bygger Rekryo"
            title="Den som söker jobb och den som anställer missar ofta varandra"
            description="Det har blivit svårare att få fäste på arbetsmarknaden efter examen. Samtidigt säger arbetsgivare att de inte hittar rätt kompetens. Båda sidor letar, men hittar inte fram till varandra."
          />

          {/* Siffrorna kommer från SCB:s registerstatistik så som Realtid återger den
              (9 september 2026). Inga egna exempel eller uppskattningar. */}
          <ScrollReveal className="mb-10 max-w-5xl">
            <div className="grid gap-10 md:grid-cols-[1.15fr_0.85fr] md:gap-16">
              <p className="text-pretty text-lg leading-[1.6] text-foreground">
                Andelen nyutexaminerade som får fäste på arbetsmarknaden har sjunkit sedan 2022, både
                för högskolan och yrkeshögskolan.
              </p>
              <p className="text-pretty text-lg leading-[1.6] text-body">
                Tolv månader efter examen syns en tydlig nedgång för dem som tog examen 2023 och 2024,
                inom alla inriktningar utom hälso- och sjukvård. På yrkeshögskolan är tappet störst
                inom data och it.
              </p>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              Källa: SCB, registerbaserad statistik, via{' '}
              <a
                href="https://www.realtid.se/karriar-ledarskap/nyutexaminerade-har-svart-att-fa-jobb-varden-trotsar-trenden/"
                className="underline underline-offset-4 hover:text-foreground"
                target="_blank"
                rel="noopener noreferrer"
              >
                Realtid, 9 september 2026
              </a>
            </p>
          </ScrollReveal>

          <ScrollReveal className="mb-8">
            <ParadoxStats />
          </ScrollReveal>

          <div className="mb-6 grid gap-x-8 gap-y-10 lg:grid-cols-2">
            <div className="border-t border-border pt-6">
              <h3 className="mb-6 text-lg font-semibold">Den som söker jobb</h3>
              <dl className="space-y-5">
                {[
                  { value: '1 av 4', text: 'nyexaminerade akademiker tjänar under studiemedelsnivån fyra månader efter examen' },
                  { value: '1 av 8', text: 'nyexaminerade uppfyller inkomstkravet för a-kassa, så många hamnar mellan studiemedel och a-kassa' },
                ].map(row => (
                  <div key={row.value} className="flex items-baseline gap-5">
                    <dt className="w-20 flex-shrink-0 text-2xl font-semibold tabular-nums tracking-tight">{row.value}</dt>
                    <dd className="text-sm leading-relaxed text-body">{row.text}</dd>
                  </div>
                ))}
              </dl>
              <blockquote className="relative mt-8 pl-8">
                <span className="absolute -top-3 left-0 text-5xl font-semibold leading-none text-muted-foreground/40" aria-hidden>&rdquo;</span>
                <p className="text-base leading-[1.65] text-foreground">
                  Ett enormt stort slöseri när studenter som investerat flera år i sina utbildningar inte lyckas komma i arbete.
                </p>
                <footer className="mt-2 text-sm text-muted-foreground">Colin Andersson, Saco studentråd</footer>
              </blockquote>
            </div>

            <div className="border-t border-border pt-6">
              <h3 className="mb-6 text-lg font-semibold">Den som anställer</h3>
              <dl className="space-y-5">
                {/* Varje siffra är kontrollerad mot källan den länkar till (2026-12-10). */}
                {[
                  {
                    value: '58%',
                    text: 'av arbetsgivarna hade problem vid sitt senaste rekryteringsförsök',
                    source: 'Arbetsförmedlingen, prognos januari 2025',
                    href: 'https://arbetsformedlingen.se/for-arbetsgivare/tips-inspiration-och-nyheter/nyheter/2025-01-14-arbetsgivarnas-storsta-utmaningar-vid-rekrytering',
                  },
                  {
                    value: '64%',
                    text: 'av beslutsfattarna med rekryteringssvårigheter säger att det saknas personer med rätt utbildning',
                    source: 'Unionen och Verian, beslutsfattare, oktober 2025',
                    href: 'https://via.tt.se/files/20109/4231423/284906/sv',
                  },
                  {
                    value: '56%',
                    text: 'av beslutsfattarna anser att regeringens arbetsmarknadspolitik i låg grad eller inte alls förbättrar matchningen',
                    source: 'Unionen och Verian, beslutsfattare, oktober 2025',
                    href: 'https://via.tt.se/files/20109/4231423/284906/sv',
                  },
                  {
                    value: '67%',
                    text: 'av Unionens medlemmar har lågt förtroende för svensk arbetsmarknadspolitik',
                    source: 'Unionen, medlemsundersökning, mars 2025',
                    href: 'https://via.tt.se/files/20109/4231423/284906/sv',
                  },
                ].map(row => (
                  <div key={row.value} className="flex items-baseline gap-5">
                    <dt className="w-20 flex-shrink-0 text-2xl font-semibold tabular-nums tracking-tight">{row.value}</dt>
                    <dd className="text-sm leading-relaxed text-body">
                      {row.text}
                      <a
                        href={row.href}
                        className="mt-1 block w-fit text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {row.source}
                      </a>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <p className="mt-10 max-w-2xl text-xl leading-[1.55] text-body">
            Det finns tillräckligt med kompetens i Sverige. Det som saknas är ett bättre sätt att hitta den.{' '}
            <strong className="font-semibold text-foreground">Det är det vi bygger.</strong>
          </p>
        </div>
      </section>

      {/* ── Övergång från problem till lösning: samma matchning sedd från båda håll ── */}
      <section className="px-6 pt-6 pb-10 lg:pt-6 lg:pb-12">
        <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
          <ScrollReveal>
            <SectionHeader
              title="En bedömning, två håll"
              description="Jobbsökaren ser varför jobbet passar och vad som saknas. Rekryteraren ser samma bedömning, gjord utan att AI:n känner till kandidatens namn, och bestämmer själv vad som händer sedan."
            />
          </ScrollReveal>
          <ScrollReveal delay={120}>
            <DualViewMockup />
          </ScrollReveal>
        </div>
      </section>

      {/* ── Så fungerar det: tre steg i en numrerad lista ── */}
      <section className="px-6 py-10 lg:py-12">
        <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <SectionHeader title="Så kommer du igång" description="Räkna med ungefär fem minuter, det mesta av tiden går åt till att hitta CV:t." />
            </div>
            <ol className="border-t border-border">
              {steps.map(s => (
                <li key={s.step} className="grid gap-2 border-b border-border py-6 sm:grid-cols-[3rem_11rem_1fr] sm:gap-6">
                  <span className="font-mono text-sm text-muted-foreground">0{s.step}</span>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="text-[15px] leading-relaxed text-body">{s.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── Live Demo ── */}
      <section id="demo" className="section-alt relative scroll-mt-20 overflow-hidden px-6 py-10 lg:py-12">
        <div className="relative mx-auto max-w-6xl 2xl:max-w-7xl">
          <ScrollReveal>
            <SectionHeader
              title="Prova med ett jobb du funderar på"
              description="Du behöver inget konto. Skriv in ett jobb och några av dina kompetenser, så ser du på några sekunder hur väl de passar ihop."
            />
            <Tabs defaultValue="seeker" className="items-start">
              <TabsList className="mb-6">
                <TabsTrigger value="seeker">Jag söker jobb</TabsTrigger>
                <TabsTrigger value="recruiter">Jag rekryterar</TabsTrigger>
              </TabsList>
              <TabsContent value="seeker" className="w-full">
                <DemoMatcher persona="seeker" />
              </TabsContent>
              <TabsContent value="recruiter" className="w-full">
                <DemoMatcher persona="recruiter" />
              </TabsContent>
            </Tabs>
          </ScrollReveal>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="px-6 py-10 lg:py-12">
        <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <SectionHeader
                title="Vad Rekryo gör"
                description="Från första CV:t till intervjun, med samma tanke hela vägen: du ska alltid kunna se varför."
              />
            </div>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {features.map((f, i) => (
                <li key={f.title} className="border-t border-border py-6">
                  <ScrollReveal delay={(i % 2) * 80}>
                    <h3 className="mb-2 text-base font-semibold">{f.title}</h3>
                    <p className="text-[15px] leading-[1.65] text-body">{f.description}</p>
                  </ScrollReveal>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Två perspektiv: samma designspråk, var sin produktvy ── */}
      <section className="px-6 py-10 lg:py-12">
        <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
          <SectionHeader
            title="Om du söker jobb, och om du anställer"
            description="Samma förklarade matchning, men olika frågor. Som jobbsökare vill du veta om du passar. Som rekryterare vill du veta vem som passar bäst."
          />

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Jobbsökare: lila genomgående */}
            <div className="panel flex flex-col overflow-hidden">
              <div className="flex flex-1 flex-col p-7 sm:p-8">
                <div className="mb-4">
                  <p className="mb-1 text-sm text-muted-foreground">Jobbsökare</p>
                  <h3 className="text-xl font-semibold">För dig som söker jobb</h3>
                </div>
                <p className="mb-6 text-body">Se varför du passar innan du söker. Ladda upp ditt CV en gång, så får varje jobb en poäng, en motivering och en lista över vad du kan förbättra.</p>
                <ul className="mb-8 flex-1 space-y-3">
                  {['CV:t analyseras automatiskt på ungefär 30 sekunder', 'Poäng och motivering för varje jobb', 'Kompetensgap med konkreta förslag', 'Intervjufrågor för just den rollen'].map(item => (
                    <li key={item} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 flex-shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <Button asChild size="lg" className="h-11 w-full">
                  <Link href="/register?roll=jobbsokare">Ladda upp ditt CV</Link>
                </Button>
                <p className="mt-3 text-center text-xs text-muted-foreground">Gratis för jobbsökare, inget kort behövs</p>
              </div>
            </div>

            {/* Rekryterare: mint genomgående */}
            <div className="panel flex flex-col overflow-hidden">
              <div className="flex flex-1 flex-col p-7 sm:p-8">
                <div className="mb-4">
                  <p className="mb-1 text-sm text-muted-foreground">Rekryterare</p>
                  <h3 className="text-xl font-semibold">För dig som rekryterar</h3>
                </div>
                <p className="mb-6 text-body">Gå från en hög ansökningar till en rangordnad lista. Varje kandidat får poäng, sammanfattning och kompetensgap, och du fattar beslutet.</p>
                <ul className="mb-8 flex-1 space-y-3">
                  {['Publicera en annons på några minuter', 'Alla sökande rangordnade 0–100 med motivering', 'Namnet döljs för AI:n vid bedömningen', 'Chatt, intervjubokning och rättviseuppföljning'].map(item => (
                    <li key={item} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 flex-shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <Button asChild size="lg" className="h-11 w-full">
                  <Link href="/register?roll=rekryterare">Publicera en annons</Link>
                </Button>
                <p className="mt-3 text-center text-xs text-muted-foreground">Gratis att publicera och matcha</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <TrustSection />

      {/* ── FAQ ── */}
      <section className="px-6 py-10 lg:py-12">
        <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeader title="Vanliga frågor" />
          </div>
          <Accordion className="border-y border-border">
            {[
              {
                id: 'faq-1',
                q: 'Kostar det något att använda Rekryo?',
                a: 'Nej. Under betan är Rekryo helt gratis för både jobbsökare och rekryterare, och du behöver inget kort för att börja.',
              },
              {
                id: 'faq-2',
                q: 'Hur fungerar AI-matchningen?',
                a: 'Rekryo plockar ut kompetenser, erfarenhet och utbildning ur ditt CV och jämför dem med annonsen. Du får ett poäng från 0 till 100, men viktigare än siffran är förklaringen: vad som matchar, vad som saknas och vad du kan göra åt det. Själva AI-modellen heter Claude och kommer från Anthropic.',
              },
              {
                id: 'faq-3',
                q: 'Är mina uppgifter säkra?',
                a: 'Din profil och dina uppgifter lagras inom EU, i Irland, och hanteras enligt GDPR. CV:t skickas till AI-modellen bara för att göra matchningen, och Anthropic använder inte uppgifterna för att träna sina modeller.',
              },
              {
                id: 'faq-4',
                q: 'Kan rekryterare se mitt CV utan att jag sökt jobbet?',
                a: 'Nej. En rekryterare ser dig bara om du har sökt deras jobb, eller om du själv har valt att synas i talangpoolen.',
              },
              {
                id: 'faq-5',
                q: 'Hur laddar jag upp mitt CV?',
                a: 'När du har skapat ett konto laddar du upp CV:t som PDF eller textfil i din profil. Analysen startar av sig själv och tar ungefär en halv minut.',
              },
              {
                id: 'faq-6',
                q: 'Fungerar det för alla typer av jobb?',
                a: 'Ja. Rekryo är inte byggt för en viss bransch och fungerar lika bra för vård och handel som för teknik, ekonomi och kreativa yrken.',
              },
            ].map((faq) => (
              <AccordionItem
                key={faq.id}
                value={faq.id}
                className="border-border"
              >
                <AccordionTrigger className="py-5 text-left text-base font-medium hover:no-underline">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-[15px] leading-relaxed text-body">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          </div>
        </div>
      </section>

      {/* ── Avslutning: samma två ingångar som heron ── */}
      <section className="px-6 py-10 lg:py-12">
        <div className="mx-auto grid max-w-6xl 2xl:max-w-7xl gap-8 border-t border-border pt-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <h2 className="max-w-xl text-3xl font-medium tracking-[-0.02em] sm:text-[2.125rem]">
            Gratis under betan. Börja med ett CV eller en annons.
          </h2>
          <div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild className="h-11 px-5">
                <Link href="/register?roll=jobbsokare">Jag söker jobb</Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-11 px-5">
                <Link href="/register?roll=rekryterare">Jag rekryterar</Link>
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Har du redan ett konto?{' '}
              <Link href="/login" className="text-foreground underline-offset-4 hover:underline">Logga in</Link>
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
