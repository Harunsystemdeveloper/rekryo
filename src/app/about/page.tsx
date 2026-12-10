import { Navbar } from '@/components/navbar'
import { Footer } from '@/components/footer'
import { Button } from '@/components/ui/button'
import { SectionHeader } from '@/components/landing/section-header'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Om oss – Rekryo',
  description: 'Varför vi bygger Rekryo: kompetensparadoxen på den svenska arbetsmarknaden och hur en förklarad matchning kan hjälpa.',
}

// Samma mönster som startsidan: siffror som data med källan under, listor med hårfina
// linjer, numrerade steg och vanliga kolumner. Inga ikoner, gradienter eller färgkodade kort.

const keyStats = [
  {
    value: '100 000+',
    label: 'arbetslösa akademiker i Sverige — högsta nivån på 20 år',
    source: 'Akademikernas a-kassa & Saco, 2025',
  },
  {
    value: '4,7%',
    label: 'akademikerarbetslöshet – högst på tio år, över pandeminivå',
    source: 'Akademikernas a-kassa, Arbetslöshetsrapporten 2025',
  },
  {
    value: '61 000',
    label: 'personer saknas inom olika yrken enligt arbetsgivarna',
    source: 'SCB, Lediga jobb och rekryteringsbehov 2025',
  },
  {
    value: '93%',
    label: 'av företagen påverkas negativt av rekryteringssvårigheter',
    source: 'Svenskt Näringsliv, Rekryteringsenkäten 2025/2026',
  },
]

const deepStats = [
  { value: '27%', label: 'av alla inskrivna arbetslösa hos Arbetsförmedlingen är akademiker', source: 'Akademikernas a-kassa 2025' },
  { value: '57%', label: 'av arbetslösa akademiker bedöms ha svag konkurrensförmåga', source: 'Akademikernas a-kassa 2025' },
  { value: '18 700', label: 'arbetslösa akademiker i snitt per månad — 17% fler än rekordåret 2020', source: 'Akademikernas a-kassa 2025' },
  { value: '25%', label: 'av rekryteringsförsök misslyckas helt', source: 'Svenskt Näringsliv 2025/2026' },
  { value: '69%', label: 'av företag anger bristande yrkeserfarenhet som rekryteringshinder', source: 'Svenskt Näringsliv 2025/2026' },
  { value: '90,0%', label: 'sysselsättningsgrad bland akademiker — högre än totalbefolkningens 81,8%', source: 'Akademikernas a-kassa 2025' },
]

// Paradoxen som resonemang. Siffrorna står redan i siffraraden ovan och upprepas inte här.
const seekerSide = [
  'Traditionella CV:n fångar sällan hela kompetensbilden',
  'ATS-system kan sortera bort rätt kandidater på nyckelord',
]
const employerSide = [
  'Arbetsgivare söker ofta exakta titlar och erfarenhet, och missar den som har kompetensen men inte orden.',
]

const causes: { title: string; description: string; source?: string }[] = [
  {
    title: 'Geografisk obalans',
    description: 'Jobb koncentreras till storstäder medan kompetens finns i hela landet. Distansarbete har minskat gapet men inte eliminerat det – kulturella och strukturella hinder kvarstår.',
  },
  {
    title: 'Utbildningsmismatch',
    description: 'Högskolan ställer om långsammare än arbetsmarknaden. Studenter utbildas för gårdagens jobb medan arbetsgivare söker morgondagens kompetenser.',
  },
  {
    title: 'Nyckelordsbaserad rekrytering',
    description: 'ATS-system filtrerar ofta bort kvalificerade kandidater baserat på exakta titlar och nyckelord – inte faktisk förmåga. Rätt kandidater faller bort, felaktiga kallas in.',
  },
  {
    title: 'Informationsasymmetri',
    description: 'Kandidater vet inte vad arbetsgivare verkligen värdesätter. Rekryterare ser inte den fulla potentialen bakom standardiserade, stela CV-format.',
  },
  {
    title: 'Nätverksbias',
    description: 'Upp till 70% av tjänster tillsätts via nätverk och kontakter. Det stänger ute talangfulla kandidater utan rätt socialt kapital – oavsett kompetens.',
    source: 'LinkedIn, undersökning om nätverkets betydelse vid anställning',
  },
  {
    title: 'Bristande kompetensdokumentation',
    description: 'Informella kompetenser, sidoprojekt och praktisk erfarenhet ryms inte i det traditionella CV:et. Mycket kompetens förblir osynlig för arbetsgivare.',
  },
]

const solution = [
  {
    step: '01',
    title: 'Analys av hela profilen',
    description: 'AI-modellen läser hela CV:t, inte bara nyckelorden, och tar med erfarenhet som går att överföra mellan roller. Hela profilen värderas, inte bara titlar.',
  },
  {
    step: '02',
    title: 'Matchning med förklaring',
    description: 'Varje matchning ger ett poäng 0–100 med transparent motivering på svenska. Kandidaten och rekryteraren ser varför matchningen är stark eller svag.',
  },
  {
    step: '03',
    title: 'Kompetensgap-analys och karriärvägledning',
    description: 'Kandidaten ser vilka kompetenser som saknas för jobbet och får konkreta förslag på hur dessa kan förvärvas – kurs, projekt eller erfarenhet.',
  },
  {
    step: '04',
    title: 'AI-rankad kandidatlista för rekryterare',
    description: 'Rekryteraren möter en rankad lista med AI-sammanfattningar, styrkor och kompetensgap per kandidat – inga manuella CV-högar, bara fokuserat beslutsunderlag.',
  },
]

const values = [
  {
    title: 'AI med transparens',
    description: 'Vi tror att AI-beslut måste vara förklaringsbara. Varje matchningspoäng kommer med motivering – inte en svart låda.',
  },
  {
    title: 'Svensk arbetsmarknad',
    description: 'Plattformen är byggd för svenska förhållanden: språk, regelverk, arbetskultur och GDPR. Inga generiska globala lösningar.',
  },
  {
    title: 'Kompetens, inte kontakter',
    description: 'Din talang och dina kompetenser ska räknas – inte ditt nätverk eller din bakgrund.',
  },
]

export default function AboutPage() {
  return (
    <div className="landing flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">

        {/* ── Hero: vänsterställd, samma tyngd som startsidan ── */}
        <section className="px-6 pt-10 pb-6 sm:pt-16 lg:pb-8">
          <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
            <h1 className="max-w-3xl text-[2.6rem] font-medium leading-[1.04] tracking-[-0.025em] sm:text-6xl">
              Varför vi bygger Rekryo
            </h1>
            <p className="mt-6 max-w-2xl text-[1.075rem] leading-[1.65] text-body">
              Sverige har både hög arbetslöshet bland akademiker och tjänster som inte går att
              tillsätta. Vi tror att en stor del av problemet är matchningen, inte kompetensen. Rekryo
              är vårt försök att göra den bättre, med en bedömning som går att förklara.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild className="h-11 px-5">
                <Link href="/register">Kom igång</Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-11 px-5">
                <Link href="#problemet">Läs om problemet</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ── Problemet i siffror: en ren siffrarad med källan under varje siffra ── */}
        <section id="problemet" className="scroll-mt-20 px-6 py-10 lg:py-12">
          <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
            <SectionHeader
              title="Problemet i siffror"
              description="Data från Svenskt Näringsliv, SCB, Saco och Akademikernas a-kassa målar en tydlig bild."
            />

            <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 xl:grid-cols-4">
              {keyStats.map(s => (
                <li key={s.value} className="flex flex-col border-t border-border pt-6 pb-8">
                  <p className="mb-4 text-5xl font-medium leading-none tracking-tight tabular-nums">{s.value}</p>
                  <p className="mb-4 flex-1 text-sm leading-relaxed text-foreground">{s.label}</p>
                  <p className="text-xs text-muted-foreground">{s.source}</p>
                </li>
              ))}
            </ul>

            <ul className="mt-6 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {deepStats.map(s => (
                <li key={s.value} className="grid grid-cols-[5rem_1fr] gap-4 border-t border-border py-5">
                  <p className="text-2xl font-medium leading-none tabular-nums">{s.value}</p>
                  <div>
                    <p className="text-sm leading-relaxed text-body">{s.label}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{s.source}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Paradoxen förklarad: två textkolumner och en slutsats ── */}
        <section className="px-6 py-10 lg:py-12">
          <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
            <SectionHeader title="Hur kan det vara brist på kompetens när tusentals akademiker är arbetslösa?" />

            <div className="grid gap-x-8 gap-y-10 lg:grid-cols-2">
              <div className="border-t border-border pt-6">
                <h3 className="mb-4 text-lg font-medium">På jobbsökarsidan</h3>
                <ul className="space-y-3">
                  {seekerSide.map(item => (
                    <li key={item} className="text-[15px] leading-relaxed text-body">{item}</li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-border pt-6">
                <h3 className="mb-4 text-lg font-medium">På arbetsgivarsidan</h3>
                <ul className="space-y-3">
                  {employerSide.map(item => (
                    <li key={item} className="text-[15px] leading-relaxed text-body">{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="mt-10 max-w-2xl text-xl leading-[1.55] text-body">
              <strong className="font-medium text-foreground">Slutsats:</strong>{' '}
              Det finns tillräckligt med kompetens i Sverige. Systemet för att hitta, matcha och
              validera den kompetensen är trasigt — inte kompetensen i sig.
            </p>
          </div>
        </section>

        {/* ── Grundorsakerna: en lista med hårfina linjer ── */}
        <section className="px-6 py-10 lg:py-12">
          <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
            <SectionHeader
              title="Varför uppstår matchningsproblemet?"
              description="Sex strukturella hinder hindrar rätt kompetens från att möta rätt möjlighet."
            />
            <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {causes.map(cause => (
                <li key={cause.title} className="border-t border-border py-7">
                  <h3 className="mb-2 text-base font-semibold">{cause.title}</h3>
                  <p className="text-[15px] leading-[1.65] text-body">{cause.description}</p>
                  {cause.source && <p className="mt-3 text-xs text-muted-foreground">{cause.source}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Lösningen: numrerade steg, som "Så kommer du igång" på startsidan ── */}
        <section className="px-6 py-10 lg:py-12">
          <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
            <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
              <div className="lg:sticky lg:top-28 lg:self-start">
                <SectionHeader
                  title="Hur Rekryo bryter paradoxen"
                  description="I stället för att jämföra nyckelord läser AI-modellen hela profilen och annonsen, och förklarar bedömningen."
                />
              </div>
              <div>
                <ol className="border-t border-border">
                  {solution.map(s => (
                    <li key={s.step} className="grid gap-2 border-b border-border py-6 sm:grid-cols-[3rem_1fr] sm:gap-6">
                      <span className="font-mono text-sm text-muted-foreground">{s.step}</span>
                      <div>
                        <h3 className="mb-2 font-semibold">{s.title}</h3>
                        <p className="text-[15px] leading-relaxed text-body">{s.description}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">Drivet av Claude (Anthropic).</span>{' '}
                  Matchningen görs med Anthropics modell Claude Sonnet. Uppgifterna lagras i EU, i Irland, och
                  Anthropic använder dem inte för att träna sina modeller. Vid matchningen får AI:n kompetenser
                  och erfarenhet, aldrig namnet.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Kärnvärden: tre vanliga kolumner ── */}
        <section className="px-6 py-10 lg:py-12">
          <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
            <SectionHeader title="Våra kärnvärden" />
            <ul className="grid gap-x-10 sm:grid-cols-3">
              {values.map(v => (
                <li key={v.title} className="border-t border-border py-7">
                  <h3 className="mb-2 text-base font-semibold">{v.title}</h3>
                  <p className="text-[15px] leading-[1.65] text-body">{v.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Avslutning: samma lugna avslut som startsidan ── */}
        <section className="px-6 py-10 lg:py-12">
          <div className="mx-auto grid max-w-6xl 2xl:max-w-7xl gap-8 border-t border-border pt-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div>
              <h2 className="max-w-xl text-3xl font-medium tracking-[-0.02em] sm:text-[2.125rem]">
                Redo att vara en del av lösningen?
              </h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-body">
                Gratis under betan, för både jobbsökare och rekryterare. Du behöver inget kort.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild className="h-11 px-5">
                <Link href="/register">Skapa konto</Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-11 px-5">
                <Link href="/login">Logga in</Link>
              </Button>
            </div>
          </div>
        </section>

      </main>
      <Footer />
    </div>
  )
}
