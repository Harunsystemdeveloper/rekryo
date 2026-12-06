'use client'

import { CountUp } from '@/components/ui/count-up'

// Siffrorna visas som data, inte som larm: stor siffra, vad den gäller och källan direkt
// under, i en rad avdelad med hårfina linjer. Inga staplar eller kort som utfyllnad.
const stats = [
  {
    end: 76,
    label: 'av svenska företag hittar inte rätt kompetens, nästan dubbelt så många som för tio år sedan',
    source: 'ManpowerGroup Talent Shortage Survey 2025',
  },
  {
    end: 93,
    label: 'av företagen drabbas negativt: expansion stoppas, projekt försenas, kostnader ökar',
    source: 'Svenskt Näringsliv, Rekryteringsenkäten 2025/2026',
  },
  {
    end: 25,
    label: 'av alla rekryteringsförsök misslyckas helt, var fjärde tjänst förblir otillsatt',
    source: 'Svenskt Näringsliv, Rekryteringsenkäten 2025/2026',
  },
  {
    end: 33,
    label: 'av företagen har skjutit upp en planerad expansion på grund av kompetensbristen',
    source: 'Svenskt Näringsliv, Rekryteringsenkäten 2025/2026',
  },
]

export function ParadoxStats() {
  return (
    <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((s, i) => (
        <li key={s.label} className="flex flex-col border-t border-border pt-6 pb-8">
          <p className="mb-4 text-5xl font-medium leading-none tracking-tight tabular-nums">
            <CountUp end={s.end} decimals={0} suffix="%" duration={1600 + i * 200} />
          </p>
          <p className="mb-4 flex-1 text-sm leading-relaxed text-foreground">{s.label}</p>
          <p className="text-xs text-muted-foreground">{s.source}</p>
        </li>
      ))}
    </ul>
  )
}
