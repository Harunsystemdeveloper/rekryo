import Link from 'next/link'
import { Logo } from '@/components/logo'
import { AI_PROCESSED_IN_EU } from '@/lib/ai/client'

const columns = [
  {
    title: 'Plattformen',
    links: [
      { href: '/about', label: 'Om oss' },
      { href: '/pricing', label: 'Priser' },
      { href: '/register', label: 'Kom igång' },
      { href: '/login', label: 'Logga in' },
    ],
  },
  {
    title: 'Juridiskt',
    links: [
      { href: '/privacy', label: 'Integritetspolicy' },
      { href: '/terms', label: 'Användarvillkor' },
      { href: '/cookies', label: 'Cookies' },
      { href: '/guidelines', label: 'Riktlinjer för rekryterare' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-muted/20">
      <div className="mx-auto max-w-6xl 2xl:max-w-7xl px-6 py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-4 md:col-span-2">
            <Link href="/" className="w-fit rounded-md focus-visible:outline-2 focus-visible:outline-offset-4" aria-label="Rekryo, startsidan">
              <Logo />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Matchar CV mot annonser med en förklarad poäng från 0 till 100, för den som söker
              jobb och den som anställer.{' '}
              {AI_PROCESSED_IN_EU ? 'Uppgifterna lagras och bearbetas i EU.' : 'Databasen och filerna lagras i EU.'}
            </p>
          </div>

          {columns.map(col => (
            <div key={col.title}>
              <p className="mb-4 text-sm font-medium text-foreground">{col.title}</p>
              <ul className="space-y-2 text-sm">
                {col.links.map(l => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-muted-foreground transition-colors hover:text-foreground">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-8 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Rekryo. Alla rättigheter förbehållna.
          </p>
          <p className="text-xs text-muted-foreground">
            Byggd i Sverige, för den svenska arbetsmarknaden
          </p>
        </div>
      </div>
    </footer>
  )
}
