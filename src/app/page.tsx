import Link from 'next/link'
import Image from 'next/image'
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
import {
  Target, Users, TrendingUp, Shield,
  ArrowRight, CheckCircle, Zap,
  FileText, BarChart3, MessageSquare,
  Search, Upload, Briefcase
} from 'lucide-react'

// Två märkesfärger, inte en regnbåge: lila och mint växlar i ett medvetet mönster.
const brandTone = {
  primary: { accent: 'text-primary' },
  mint: { accent: 'text-mint-foreground' },
}

const features = [
  {
    icon: FileText,
    title: 'Läser ditt CV åt dig',
    description: 'Ladda upp CV:t en gång. Rekryo plockar ut kompetenser, erfarenhet och utbildning, så slipper du skriva samma sak i varje ansökan.',
    ...brandTone.primary,
  },
  {
    icon: Target,
    title: 'Ärliga matchningar',
    description: 'Varje jobb får ett poäng från 0 till 100 och en förklaring på vanlig svenska av varför.',
    ...brandTone.mint,
  },
  {
    icon: TrendingUp,
    title: 'Vad som saknas',
    description: 'Se vad som skiljer dig från drömjobbet och vad du kan göra för att komma närmare.',
    ...brandTone.primary,
  },
  {
    icon: Users,
    title: 'En lista du hinner läsa',
    description: 'Som rekryterare får du de sökande rangordnade med en kort sammanfattning, i stället för en hög med PDF:er.',
    ...brandTone.mint,
  },
  {
    icon: MessageSquare,
    title: 'Förberedd till intervjun',
    description: 'Öva på frågor som är troliga för just den rollen, utifrån annonsen och din bakgrund.',
    ...brandTone.primary,
  },
  {
    icon: Shield,
    title: 'Dina uppgifter stannar i EU',
    description: 'Allt lagras i Irland och hanteras enligt GDPR. Du kan när som helst ladda ner allt eller radera kontot.',
    ...brandTone.mint,
  },
]


const steps = [
  { step: '1', title: 'Skapa konto', desc: 'Välj om du söker jobb eller anställer. Det tar under en minut och kostar ingenting.' },
  { step: '2', title: 'Ladda upp CV eller annons', desc: 'Rekryo läser igenom det och plockar ut det som spelar roll: kompetenser, erfarenhet och krav.' },
  { step: '3', title: 'Se hur väl det passar', desc: 'Ett poäng från 0 till 100, med en förklaring av vad som stämmer, vad som saknas och vad du kan göra åt det.' },
]

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      {/* ── Hero: text i en kolumn, sedan produkten i full bredd under ── */}
      <section className="px-6 pt-16 pb-16 sm:pt-24 lg:pb-24">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:gap-16">
            <h1 className="max-w-3xl text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-6xl lg:text-[4.25rem]">
              Ett CV är mer än nyckelorden i det.
            </h1>
            <div className="lg:pb-2">
              <p className="mb-6 max-w-md text-[1.075rem] leading-[1.65] text-foreground/75">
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

          <div className="mt-14 lg:mt-20">
            <MatchCardMockup />
          </div>

          <p className="mt-10 max-w-2xl border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">
            Uppgifterna lagras i EU. Varje AI-bedömning loggas, namn skickas aldrig till modellen,
            och det är alltid en människa som fattar beslutet.{' '}
            <Link href="#fortroende" className="text-foreground underline-offset-4 hover:underline">Så fungerar det</Link>
          </p>
        </div>
      </section>

      {/* ── Paradoxen: samma problem sett från två håll ── */}
      <section id="problemet" className="scroll-mt-20 px-6 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHeader
            eyebrow="Varför vi bygger Rekryo"
            title="Den som söker jobb och den som anställer missar ofta varandra"
            description="Det har blivit svårare att få fäste på arbetsmarknaden efter examen. Samtidigt säger arbetsgivare att de inte hittar rätt kompetens. Båda sidor letar, men hittar inte fram till varandra."
          />

          {/* Siffrorna kommer från SCB:s registerstatistik så som Realtid återger den
              (9 september 2026). Inga egna exempel eller uppskattningar. */}
          <ScrollReveal className="mb-16 max-w-5xl">
            <div className="grid gap-10 md:grid-cols-[1.15fr_0.85fr] md:gap-16">
              <p className="text-pretty text-xl leading-[1.55] text-foreground/90 sm:text-2xl">
                Av dem som tog högskoleexamen 2022 var 86 procent förankrade på arbetsmarknaden sex
                månader senare. Sedan dess har andelen sjunkit, både för högskolan och yrkeshögskolan.
              </p>
              <p className="text-pretty text-lg leading-[1.6] text-foreground/75">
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

          <ScrollReveal className="mb-6">
            <ParadoxStats />
          </ScrollReveal>

          <div className="mb-6 grid gap-6 lg:grid-cols-2">
            <div className="panel overflow-hidden p-7 sm:p-8">
              <div className="-mx-7 -mt-7 mb-7 sm:-mx-8 sm:-mt-8">
                <Image
                  src="/images/jobbsokare-pa-cafe.jpg"
                  alt="En ung kvinna i stickad tröja skriver på sin laptop vid ett cafébord"
                  width={1408}
                  height={768}
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="photo aspect-[16/9] w-full object-cover object-[60%_30%]"
                />
              </div>
              <div className="mb-6 flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden />
                <h3 className="text-lg font-semibold">Den som söker jobb</h3>
              </div>
              <dl className="space-y-5">
                {[
                  { value: '1 av 4', text: 'nyexaminerade akademiker tjänar under studiemedelsnivån fyra månader efter examen' },
                  { value: '1 av 8', text: 'nyexaminerade uppfyller inkomstkravet för a-kassa, så många hamnar mellan studiemedel och a-kassa' },
                ].map(row => (
                  <div key={row.value} className="flex items-baseline gap-5">
                    <dt className="w-20 flex-shrink-0 text-2xl font-semibold tabular-nums tracking-tight">{row.value}</dt>
                    <dd className="text-sm leading-relaxed text-muted-foreground">{row.text}</dd>
                  </div>
                ))}
              </dl>
              <blockquote className="relative mt-8 pl-8">
                <span className="absolute -top-3 left-0 text-5xl font-semibold leading-none text-primary/30" aria-hidden>&rdquo;</span>
                <p className="text-base leading-[1.65] text-foreground/85">
                  Ett enormt stort slöseri när studenter som investerat flera år i sina utbildningar inte lyckas komma i arbete.
                </p>
                <footer className="mt-2 text-sm text-muted-foreground">Colin Andersson, Saco studentråd</footer>
              </blockquote>
            </div>

            <div className="panel overflow-hidden p-7 sm:p-8">
              <div className="-mx-7 -mt-7 mb-7 sm:-mx-8 sm:-mt-8">
                <Image
                  src="/images/rekryterare-vid-skrivbord.jpg"
                  alt="En kvinna i grön tröja går igenom en lista med sökande på sin laptop i ett kontor med trädetaljer"
                  width={1408}
                  height={768}
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="photo aspect-[16/9] w-full object-cover object-[55%_35%]"
                />
              </div>
              <div className="mb-6 flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden />
                <h3 className="text-lg font-semibold">Den som anställer</h3>
              </div>
              <dl className="space-y-5">
                {[
                  { value: '58%', text: 'av arbetsgivarna fick problem vid sitt senaste rekryteringsförsök' },
                  { value: '60%', text: 'anger bristande erfarenhet eller fel utbildning som rekryteringshinder' },
                  { value: '56%', text: 'av beslutsfattarna ser att politiken bidragit lite eller inget till bättre matchning' },
                  { value: '67%', text: 'av Unionens medlemmar har lågt förtroende för regeringens arbetsmarknadspolitik' },
                ].map(row => (
                  <div key={row.value} className="flex items-baseline gap-5">
                    <dt className="w-20 flex-shrink-0 text-2xl font-semibold tabular-nums tracking-tight">{row.value}</dt>
                    <dd className="text-sm leading-relaxed text-muted-foreground">{row.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <p className="mt-16 max-w-2xl text-xl leading-[1.55] text-foreground/80">
            Det finns tillräckligt med kompetens i Sverige. Det som saknas är ett bättre sätt att hitta den.{' '}
            <strong className="font-semibold text-foreground">Det är det vi bygger.</strong>
          </p>
        </div>
      </section>

      {/* ── Övergång från problem till lösning: samma matchning sedd från båda håll ── */}
      <section className="px-6 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl">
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

      {/* ── Så fungerar det: tre steg och en bild från en genomgång ── */}
      <section className="px-6 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHeader title="Så kommer du igång" description="Räkna med ungefär fem minuter, det mesta av tiden går åt till att hitta CV:t." />

          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
            <ol className="border-t border-border">
              {steps.map(s => (
                <li key={s.step} className="grid gap-2 border-b border-border py-6 sm:grid-cols-[3rem_10rem_1fr] sm:gap-6">
                  <span className="font-mono text-sm text-muted-foreground">0{s.step}</span>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
                </li>
              ))}
            </ol>
            <Image
              src="/images/genomgang-vid-bord.jpg"
              alt="Två kollegor går igenom en lista på en laptop vid ett litet bord"
              width={1264}
              height={848}
              sizes="(min-width: 1024px) 480px, 100vw"
              className="photo aspect-[4/3] w-full rounded-xl border border-border object-cover max-lg:max-h-80"
            />
          </div>
        </div>
      </section>

      {/* ── Live Demo ── */}
      <section id="demo" className="section-alt relative scroll-mt-20 overflow-hidden px-6 py-20 lg:py-24">
        <div className="relative mx-auto max-w-6xl">
          <ScrollReveal>
            <SectionHeader
              title="Prova med ett jobb du funderar på"
              description="Du behöver inget konto. Skriv in ett jobb och några av dina kompetenser, så ser du på några sekunder hur väl de passar ihop."
            />
            <Tabs defaultValue="seeker" className="items-center">
              <TabsList className="mb-6">
                <TabsTrigger value="seeker" className="gap-1.5"><Zap className="h-3.5 w-3.5" /> Jag söker jobb</TabsTrigger>
                <TabsTrigger value="recruiter" className="gap-1.5"><BarChart3 className="h-3.5 w-3.5" /> Jag rekryterar</TabsTrigger>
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
      <section className="px-6 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <SectionHeader
                title="Vad Rekryo gör"
                description="Från första CV:t till intervjun, med samma tanke hela vägen: du ska alltid kunna se varför."
              />
            </div>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {features.map((f, i) => (
                <li key={f.title} className="border-t border-border py-7">
                  <ScrollReveal delay={(i % 2) * 80}>
                    <f.icon className={`mb-4 h-5 w-5 ${f.accent}`} aria-hidden />
                    <h3 className="mb-2 text-base font-semibold">{f.title}</h3>
                    <p className="text-sm leading-[1.7] text-muted-foreground">{f.description}</p>
                  </ScrollReveal>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Två perspektiv: samma designspråk, var sin produktvy ── */}
      <section className="section-alt px-6 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHeader
            title="Om du söker jobb, och om du anställer"
            description="Samma förklarade matchning, men olika frågor. Som jobbsökare vill du veta om du passar. Som rekryterare vill du veta vem som passar bäst."
          />

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Jobbsökare: lila genomgående */}
            <div className="panel flex flex-col overflow-hidden">
              <div className="mockup-stage border-b border-border bg-muted/40 p-6 sm:p-8 lg:min-h-[24rem]" aria-hidden>
                <div className="mockup-card rounded-xl border border-border bg-card p-4 sm:p-5">
                  <p className="mb-4 text-xs font-medium text-muted-foreground">Dina bästa matchningar</p>
                  <div className="space-y-3.5">
                    {[
                      { title: 'Undersköterska, akutmottagning', company: 'Nordvik Vård AB · publicerad i dag', score: 87 },
                      { title: 'Vårdadministratör', company: 'Region Mälardalen · 3 dagar sedan', score: 74 },
                      { title: 'Kundtjänst, vårdguiden', company: 'Hälsolinjen · 1 vecka sedan', score: 61 },
                    ].map((job, i) => (
                      <div key={job.title}>
                        <div className="mb-1.5 flex items-baseline justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{job.title}</p>
                            <p className="truncate text-xs text-muted-foreground">{job.company}</p>
                          </div>
                          <span className={`text-sm font-semibold tabular-nums ${i === 0 ? 'text-mint-foreground' : 'text-foreground/80'}`}>{job.score}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div className={`h-full rounded-full ${i === 0 ? 'bg-mint' : 'bg-primary/60'}`} style={{ width: `${job.score}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
                    <TrendingUp className="h-3.5 w-3.5 text-amber-500" />
                    Saknas oftast: <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 font-medium text-amber-700 dark:text-amber-400">TakeCare</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-7 sm:p-8">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                    <Search className="h-5 w-5" aria-hidden />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">Jobbsökare</p>
                    <h3 className="text-xl font-semibold">För dig som söker jobb</h3>
                  </div>
                </div>
                <p className="mb-6 text-muted-foreground">Se varför du passar innan du söker. Ladda upp ditt CV en gång, så får varje jobb en poäng, en motivering och en lista över vad du kan förbättra.</p>
                <ul className="mb-8 flex-1 space-y-3">
                  {['CV:t analyseras automatiskt på ungefär 30 sekunder', 'Poäng och motivering för varje jobb', 'Kompetensgap med konkreta förslag', 'Intervjufrågor för just den rollen'].map(item => (
                    <li key={item} className="flex items-center gap-2.5 text-sm">
                      <CheckCircle className="h-4 w-4 flex-shrink-0 text-primary" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <Button asChild size="lg" className="h-11 w-full">
                  <Link href="/register?roll=jobbsokare"><Upload className="mr-2 h-4 w-4" aria-hidden />Ladda upp ditt CV</Link>
                </Button>
                <p className="mt-2.5 text-center text-xs text-muted-foreground">Gratis för jobbsökare, inget kort behövs</p>
              </div>
            </div>

            {/* Rekryterare: mint genomgående */}
            <div className="panel flex flex-col overflow-hidden">
              <div className="mockup-stage border-b border-border bg-muted/40 p-6 sm:p-8 lg:min-h-[24rem]" aria-hidden>
                <div className="mockup-card rounded-xl border border-border bg-card p-4 sm:p-5">
                  <p className="mb-4 text-xs font-medium text-muted-foreground">Sökande · Undersköterska, akutmottagning</p>
                  <div className="space-y-2">
                    {[
                      { initials: 'AH', name: 'Amira Hassan', score: 87, status: 'Shortlistad', tone: 'bg-mint/15 text-mint-foreground', avatar: 'bg-primary/15 text-primary' },
                      { initials: 'JB', name: 'Jonas Berg', score: 81, status: 'Granskad', tone: 'bg-primary/10 text-primary', avatar: 'bg-mint/15 text-mint-foreground' },
                      { initials: 'LS', name: 'Linnea Sundqvist', score: 74, status: 'Ny', tone: 'bg-muted text-muted-foreground', avatar: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
                    ].map((c, i) => (
                      <div key={c.initials} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${i === 0 ? 'bg-primary/[0.06] ring-1 ring-primary/20' : ''}`}>
                        <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${c.avatar}`}>{c.initials}</span>
                        <span className="flex-1 truncate text-sm font-medium">{c.name}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${c.tone}`}>{c.status}</span>
                        <span className="w-7 text-right text-sm font-semibold tabular-nums">{c.score}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
                    <span className="font-medium text-foreground">AI-sammanfattning:</span> Stark inom akutsjukvård och triage. Saknar erfarenhet av TakeCare.
                  </p>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-7 sm:p-8">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint/10 text-mint-foreground ring-1 ring-mint/25">
                    <BarChart3 className="h-5 w-5" aria-hidden />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mint-foreground">Rekryterare</p>
                    <h3 className="text-xl font-semibold">För dig som rekryterar</h3>
                  </div>
                </div>
                <p className="mb-6 text-muted-foreground">Gå från en hög ansökningar till en rangordnad lista. Varje kandidat får poäng, sammanfattning och kompetensgap, och du fattar beslutet.</p>
                <ul className="mb-8 flex-1 space-y-3">
                  {['Publicera en annons på några minuter', 'Alla sökande rangordnade 0–100 med motivering', 'Namnet döljs för AI:n vid bedömningen', 'Chatt, intervjubokning och rättviseuppföljning'].map(item => (
                    <li key={item} className="flex items-center gap-2.5 text-sm">
                      <CheckCircle className="h-4 w-4 flex-shrink-0 text-mint-foreground" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <Button asChild size="lg" className="h-11 w-full bg-mint text-[#13121C] hover:bg-mint/90">
                  <Link href="/register?roll=rekryterare"><Briefcase className="mr-2 h-4 w-4" aria-hidden />Publicera en annons</Link>
                </Button>
                <p className="mt-2.5 text-center text-xs text-muted-foreground">Gratis att publicera och matcha</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <TrustSection />

      {/* ── FAQ ── */}
      <section className="section-alt px-6 py-20 lg:py-24">
        <div className="mx-auto max-w-2xl">
          <SectionHeader title="Vanliga frågor" />
          <Accordion className="space-y-3">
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
                className="rounded-xl border border-border bg-card px-6 transition-colors hover:border-primary/30 data-[state=open]:border-primary/40"
              >
                <AccordionTrigger className="py-5 text-left text-base font-medium hover:no-underline">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-sm leading-relaxed text-muted-foreground">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* ── Avslutning: samma två ingångar som heron, med en lugn bild bredvid ── */}
      <section className="px-6 py-20 lg:py-28">
        <div className="mx-auto grid max-w-6xl gap-10 border-t border-border pt-12 md:grid-cols-[1fr_0.8fr] md:items-center lg:gap-16">
          <div>
            <h2 className="mb-8 max-w-md text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
              Gratis under betan. Börja med ett CV eller en annons.
            </h2>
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
          <Image
            src="/images/vid-fonstret.jpg"
            alt="En kvinna med en laptop under armen läser på sin mobil vid ett fönster"
            width={1264}
            height={848}
            sizes="(min-width: 768px) 440px, 100vw"
            className="photo aspect-[4/3] w-full rounded-xl border border-border object-cover object-[40%_center] max-md:max-h-72"
          />
        </div>
      </section>

      <Footer />
    </div>
  )
}
