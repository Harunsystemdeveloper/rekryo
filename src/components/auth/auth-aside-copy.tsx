'use client'

import { usePathname, useSearchParams } from 'next/navigation'

// Vänsterpanelens text. På registreringen följer den vald roll (?roll=rekryterare), så att
// en rekryterare ser vad som faktiskt finns för dem. Varje punkt motsvarar en funktion i
// produkten: poäng per område (match-breakdown-view), CV-sammanfattning (ai_summary),
// talangpoolen (talent_pool_visible, samtycke), rättvisestatistiken (frivilliga uppgifter)
// och justerbar poäng som loggas (score-explainer). Ändras funktionerna ska texten ändras.
const RECRUITER_POINTS = [
  'En rankad kandidatlista per annons, med poäng 0–100 och en motivering för kompetens, erfarenhet och utbildning.',
  'En kort sammanfattning av varje kandidats CV.',
  'En talangpool med jobbsökare som själva har valt att synas.',
  'Statistik över om köns- och åldersgrupper går vidare i olika takt, byggd på frivilliga uppgifter.',
  'Poängen är ett stöd. Du kan justera den, och justeringen loggas med din motivering.',
]

export function AuthAsideCopy() {
  const pathname = usePathname()
  const params = useSearchParams()
  const recruiter = pathname === '/register' && params.get('roll') === 'rekryterare'

  return recruiter ? (
    <>
      <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
        Det här finns i Rekryo för rekryterare idag:
      </p>
      <ul className="mt-4 divide-y divide-border border-t border-border">
        {RECRUITER_POINTS.map(point => (
          <li key={point} className="py-3 text-sm leading-relaxed text-foreground/90">{point}</li>
        ))}
      </ul>
    </>
  ) : (
    <DefaultCopy />
  )
}

export function DefaultCopy() {
  return (
    <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
      Rekryo läser CV och annons och visar exakt hur väl de matchar, och vad som saknas. Samma
      bedömning för dig och rekryteraren.
    </p>
  )
}
