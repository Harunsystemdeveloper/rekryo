import Link from 'next/link'
import { Logo } from '@/components/logo'

// Delas av inloggning, registrering, onboarding och lösenordsåterställning.
// Vänsterpanelen följer temat: bandtonen i ljust läge och kortets ton i mörkt, så att den inte
// väger tyngre än formuläret. Rubrik och ingress är startsidans egna.
// Båda kolumnerna börjar sitt innehåll på samma höjd (TOP), så att vänsterrubriken och
// formulärets rubrik står på en gemensam linje. Formuläret har en fast vänstermarginal från
// skarven i stället för att centreras, så att den tomma ytan blir en marginal till höger.
const TOP = 'lg:pt-[clamp(5rem,28vh,16rem)]'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const year = new Date().getFullYear()

  return (
    <div className="flex min-h-screen bg-background">
      {/* ── Vänster: lugn varumärkeskolumn ── */}
      <aside className={`relative hidden w-5/12 max-w-[560px] flex-shrink-0 border-r border-border bg-muted px-10 pb-24 dark:bg-card lg:block xl:px-12 ${TOP}`}>
        <Link
          href="/"
          className="absolute left-10 top-10 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 xl:left-12"
          aria-label="Rekryo, startsidan"
        >
          <Logo />
        </Link>

        <div className="max-w-sm">
          <p className="text-[2rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground">
            Ett CV är mer än nyckelorden i det.
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
            Rekryo läser CV:t och annonsen ungefär som en erfaren rekryterare och säger hur väl de
            passar, och vad som fattas. Den som anställer ser samma bedömning och bestämmer själv.
          </p>
          <p className="mt-8 border-t border-border pt-4 text-sm text-muted-foreground">
            Uppgifterna lagras i EU
          </p>
        </div>

        <p className="absolute bottom-10 left-10 text-xs text-muted-foreground xl:left-12">© {year} Rekryo</p>
      </aside>

      {/* ── Höger: formuläret direkt på sidans yta ── */}
      <div className="flex flex-1 flex-col">
        <header className="border-b border-border px-6 py-5 lg:hidden">
          <Link
            href="/"
            className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-4"
            aria-label="Rekryo, startsidan"
          >
            <Logo />
          </Link>
        </header>

        <main className={`flex flex-1 items-center justify-center px-6 py-12 lg:items-start lg:justify-start lg:pb-16 lg:pl-28 lg:pr-10 ${TOP}`}>
          {children}
        </main>

        <footer className="px-6 py-4 text-center lg:hidden">
          <p className="text-xs text-muted-foreground">Uppgifterna lagras i EU · © {year} Rekryo</p>
        </footer>
      </div>
    </div>
  )
}
