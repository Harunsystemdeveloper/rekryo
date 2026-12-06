import { Check, AlertTriangle, Search, ChevronDown } from 'lucide-react'

// Heron visar rekryterarens kandidatvy som ett platt skärmklipp: lista till vänster,
// vald kandidat till höger. Ingen webbläsarram, ingen uppspelning, så vyn är alltid
// komplett, även i en skärmdump eller utan JavaScript. Innehållet speglar den riktiga
// matchningen: samma fyra delpoäng som AI:n returnerar (src/lib/ai/claude.ts), uppfyllda
// krav och kompetensgap. Företaget och kandidaterna är påhittade.

const candidates = [
  { name: 'Amira Hassan', meta: '4 år · Akademiska', score: 87, status: 'Shortlistad', applied: 'i går' },
  { name: 'Jonas Berg', meta: '6 år · Västmanland', score: 81, status: 'Granskad', applied: '2 dagar' },
  { name: 'Linnea Sundqvist', meta: '2 år · nyexad', score: 74, status: 'Ny', applied: '2 dagar' },
  { name: 'Erik Lindholm', meta: '9 år · hemtjänst', score: 69, status: 'Ny', applied: '3 dagar' },
  { name: 'Sofia Nyberg', meta: '1 år · bemanning', score: 63, status: 'Ny', applied: '4 dagar' },
  { name: 'Mehmet Yilmaz', meta: '3 år · äldreboende', score: 58, status: 'Ny', applied: '5 dagar' },
]

const categories = [
  { label: 'Kompetens', value: 92 },
  { label: 'Erfarenhet', value: 85 },
  { label: 'Utbildning', value: 80 },
  { label: 'Mjuka kompetenser', value: 76 },
]

export function MatchCardMockup() {
  return (
    <figure>
      <div
        aria-hidden
        className="overflow-hidden rounded-lg border border-border bg-card text-left text-foreground"
      >
        {/* Appens egen verktygsrad, inte en webbläsare */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-2.5 text-[13px]">
          <span className="font-medium">Undersköterska, akutmottagning</span>
          <span className="hidden text-muted-foreground sm:inline">Nordvik Vård AB · Uppsala</span>
          <span className="ml-auto hidden items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground md:inline-flex">
            <Search className="h-3 w-3" />Sök bland 24 sökande
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">
            Poäng <ChevronDown className="h-3 w-3" />
          </span>
        </div>

        <div className="grid md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          {/* Kandidatlistan */}
          <div className="border-b border-border md:border-b-0 md:border-r">
            <div className="grid grid-cols-[1fr_auto_2.5rem] gap-3 border-b border-border px-4 py-2 font-mono text-[11px] text-muted-foreground">
              <span>Sökande</span>
              <span className="hidden sm:inline">Status</span>
              <span className="text-right">Poäng</span>
            </div>
            <ul className="text-[13px]">
              {candidates.map((c, i) => (
                <li
                  key={c.name}
                  className={`grid grid-cols-[1fr_auto_2.5rem] items-center gap-3 border-b border-border px-4 py-2.5 last:border-b-0 ${i === 0 ? 'bg-muted' : ''} ${i > 3 ? 'hidden md:grid' : ''}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{c.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{c.meta} · sökte för {c.applied} sedan</span>
                  </span>
                  <span className={`hidden text-xs sm:inline ${i === 0 ? 'text-mint-foreground' : 'text-muted-foreground'}`}>{c.status}</span>
                  <span className="text-right font-mono tabular-nums">{c.score}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Vald kandidat */}
          <div className="space-y-5 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="font-medium">Amira Hassan</p>
                <p className="text-xs text-muted-foreground">Undersköterska · 4 års erfarenhet · Uppsala</p>
              </div>
              <p className="text-right">
                <span className="font-mono text-2xl tabular-nums leading-none">87</span>
                <span className="ml-1 text-xs text-muted-foreground">/100</span>
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
              {categories.map(c => (
                <div key={c.label}>
                  <div className="mb-1 flex justify-between">
                    <dt className="text-muted-foreground">{c.label}</dt>
                    <dd className="font-mono tabular-nums">{c.value}</dd>
                  </div>
                  <div className="h-1 rounded-full bg-muted">
                    <div className="h-full rounded-full bg-foreground/70" style={{ width: `${c.value}%` }} />
                  </div>
                </div>
              ))}
            </dl>

            <ul className="space-y-2 border-t border-border pt-4 text-[13px] leading-snug">
              <li className="flex gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-mint-foreground" />
                5 av 6 krav: akutsjukvård, triage, läkemedel, journalföring, teamarbete
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-mint-foreground" />
                4 års erfarenhet, annonsen kräver minst 3
              </li>
              <li className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                Har inte arbetat i TakeCare (har Cosmic)
              </li>
            </ul>

            <div className="rounded-md bg-muted px-3 py-2.5 text-[13px]">
              <p className="text-[11px] text-muted-foreground">Din anteckning · i går 16:42</p>
              <p className="mt-0.5 leading-snug">Ring på tisdag. Fråga hur snabbt hon kom in i Cosmic.</p>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-muted-foreground">
        Rekryterarens vy för en tjänst. Namnen är påhittade. Vid matchningen får AI:n kompetenser och erfarenhet, aldrig namnet.
      </figcaption>
    </figure>
  )
}
