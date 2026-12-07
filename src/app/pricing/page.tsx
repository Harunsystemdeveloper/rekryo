import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Navbar } from '@/components/navbar'
import { Footer } from '@/components/footer'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Priser – Rekryo' }

// Samma löfte som startsidan och About: gratis under betan, inget kort. Listorna beskriver
// funktioner som finns i produkten idag.
const seekerFeatures = [
  'Ladda upp CV och få en analys av kompetenser och erfarenhet',
  'Se matchningspoäng 0–100 per jobb',
  'Se vilka kompetenser som saknas för varje annons',
  'Intervjufrågor anpassade efter annonsen',
  'Sök jobb och följ dina ansökningar',
  'Spara jobb du vill återkomma till',
  'Skriv direkt med rekryterare',
]

const recruiterFeatures = [
  'Skapa och publicera jobbannonser',
  'Rankad kandidatlista per annons, med motivering',
  'Sammanfattning av varje kandidats CV',
  'Talangpool med jobbsökare som valt att synas',
  'Statusar, shortlist och intervjubokning',
  'Skriv direkt med kandidater',
  'Statistik över annonser och urval',
]

const PLANS = [
  {
    title: 'Jobbsökare',
    description: 'Se hur du matchar varje jobb och vad som saknas.',
    features: seekerFeatures,
    cta: 'Skapa konto',
    href: '/register',
    primary: true,
  },
  {
    title: 'Rekryterare',
    description: 'Ranka de sökande per annons, med en motivering för varje poäng.',
    features: recruiterFeatures,
    cta: 'Skapa konto för rekryterare',
    href: '/register?roll=rekryterare',
    primary: false,
  },
]

export default function PricingPage() {
  return (
    <div className="landing flex min-h-screen flex-col bg-background">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-20">
        <div className="max-w-2xl">
          <h1 className="text-[2.5rem] font-medium leading-[1.1] tracking-[-0.025em] sm:text-5xl">Gratis under betan</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-body sm:text-lg">
            Både jobbsökare och rekryterare använder Rekryo utan kostnad medan tjänsten är i beta. Du behöver inget kort.
          </p>
        </div>

        <div className="mt-16 grid gap-12 md:grid-cols-2">
          {PLANS.map(plan => (
            <section key={plan.title} aria-labelledby={`plan-${plan.title}`} className="flex flex-col border-t pt-6">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id={`plan-${plan.title}`} className="text-xl font-medium">{plan.title}</h2>
                <p className="text-sm tabular-nums text-muted-foreground">0 kr under betan</p>
              </div>
              <p className="mt-2 text-[15px] text-body">{plan.description}</p>
              <ul className="mt-6 flex-1 divide-y border-y">
                {plan.features.map(f => (
                  <li key={f} className="py-2.5 text-sm">{f}</li>
                ))}
              </ul>
              <div className="mt-6">
                <Button asChild variant={plan.primary ? 'default' : 'outline'}>
                  <Link href={plan.href}>{plan.cta}</Link>
                </Button>
              </div>
            </section>
          ))}
        </div>

        <p className="mt-16 max-w-2xl text-sm text-muted-foreground">
          Vi tar inte betalt under betan. Om det ändras får du veta det i god tid innan.
        </p>
      </main>

      <Footer />
    </div>
  )
}
