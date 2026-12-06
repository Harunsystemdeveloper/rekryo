import Link from 'next/link'
import { Logo } from '@/components/logo'

// Delas av inloggning, registrering, onboarding och lösenordsåterställning.
// Vänsterpanelen följer temat och använder samma ytsteg som startsidans band, med en hårfin
// kant mot formuläret. Rubrik och ingress är startsidans egna, så sidorna säger samma sak.
// Formuläret står direkt på sidans yta, utan kort, på kolumnens optiska mitt.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const year = new Date().getFullYear()

  return (
    <div className="flex min-h-screen bg-background">
      {/* ── Vänster: lugn varumärkeskolumn ── */}
      <aside className="hidden w-5/12 max-w-[560px] flex-shrink-0 flex-col border-r border-border bg-muted p-10 lg:flex xl:p-12">
        <Link
          href="/"
          className="w-fit rounded-md focus-visible:outline-2 focus-visible:outline-offset-4"
          aria-label="Rekryo, startsidan"
        >
          <Logo />
        </Link>

        <div className="my-auto max-w-sm py-12">
          <p className="text-[2rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground">
            Ett CV är mer än nyckelorden i det.
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
            Rekryo läser CV:t och annonsen ungefär som en erfaren rekryterare och säger hur väl de
            passar, och vad som fattas. Den som anställer ser samma bedömning och bestämmer själv.
          </p>
        </div>

        <p className="text-xs text-muted-foreground">© {year} Rekryo</p>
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

        <main className="flex flex-1 items-center justify-center px-6 py-12 lg:pb-[10vh]">
          {children}
        </main>

        <footer className="px-6 py-4 text-center lg:hidden">
          <p className="text-xs text-muted-foreground">© {year} Rekryo</p>
        </footer>
      </div>
    </div>
  )
}
