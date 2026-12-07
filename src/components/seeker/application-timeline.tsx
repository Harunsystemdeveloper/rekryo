interface Props {
  status: string
  hasInterview: boolean
  decided: boolean
}

const STEPS = [
  { key: 'submitted', label: 'Inskickad' },
  { key: 'reviewed', label: 'Granskad' },
  { key: 'shortlisted', label: 'Shortlist' },
  { key: 'interview', label: 'Intervju' },
  { key: 'decided', label: 'Beslut' },
] as const

/**
 * Härleder vilka steg som är uppnådda från flera olika signaler (status, om en intervju
 * bokats, om ett slutgiltigt beslut fattats) istället för att anta att pipelinen alltid
 * går i en rak stegordning — en rekryterare kan t.ex. hoppa direkt från "Ny" till
 * "Accepterad" utan att någonsin markera "Shortlistad".
 */
function reachedSteps(status: string, hasInterview: boolean, decided: boolean): boolean[] {
  return [
    true,
    status !== 'pending' || decided,
    status === 'shortlisted' || status === 'accepted',
    hasInterview,
    decided,
  ]
}

// Lugn stegrad: små prickar och läsbara etiketter. Avklarat i textfärg, kommande dämpat,
// ett avslag som sista steg i röd text. Ingen ikon bär betydelsen, texten gör det.
export function ApplicationTimeline({ status, hasInterview, decided }: Props) {
  const reached = reachedSteps(status, hasInterview, decided)
  const isRejected = decided && status === 'rejected'

  return (
    <ol className="flex w-full" aria-label="Ansökans steg">
      {STEPS.map((step, i) => {
        const done = reached[i]
        const isLast = i === STEPS.length - 1
        const rejectedHere = isLast && isRejected
        return (
          <li key={step.key} className="flex-1 last:flex-none">
            <div className="flex items-center" aria-hidden>
              <span className={`h-2 w-2 flex-shrink-0 rounded-full ${
                rejectedHere ? 'bg-destructive' : done ? 'bg-primary' : 'bg-border'
              }`} />
              {!isLast && (
                <span className={`mx-1.5 h-px flex-1 ${reached[i + 1] ? 'bg-primary/60' : 'bg-border'}`} />
              )}
            </div>
            <span className={`mt-1.5 block whitespace-nowrap pr-2 text-xs ${
              rejectedHere ? 'text-destructive' : done ? 'text-foreground' : 'text-muted-foreground'
            }`}>
              {rejectedHere ? 'Ej vidare' : step.label}
              <span className="sr-only">{done ? ', klart' : ', återstår'}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
