import { Lock, ArrowRight, ScrollText } from 'lucide-react'

// Visar hur granskningsloggen ser ut i stället för att bara påstå att den finns. Raderna
// följer det ai_decision_logs faktiskt sparar: beslutstyp, poäng, modell och, vid en
// mänsklig justering, ny poäng och motivering (override-score). Innehållet är påhittat.

const rows = [
  { time: '14:11', type: 'Rättviseanalys', detail: 'Ingen grupp under 4/5-gränsen', actor: 'ai' as const, model: 'beräkning' },
  { time: '14:09', type: 'Poäng justerad', detail: 'Kandidat K-1042 · 87 → 80', actor: 'human' as const, reason: 'Saknar körkort, som krävs för hemtjänstpass.' },
  { time: '14:02', type: 'Matchning', detail: 'Kandidat K-1042 · 87 av 100', actor: 'ai' as const, model: 'claude-sonnet-4-6' },
  { time: '14:01', type: 'CV-analys', detail: '14 kompetenser, 4 års erfarenhet', actor: 'ai' as const, model: 'claude-sonnet-4-6' },
]

export function AuditLogMockup() {
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Loggen */}
      <div className="mockup-card overflow-hidden rounded-xl border border-border bg-card lg:col-span-3" aria-hidden>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-5 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <ScrollText className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
            AI-logg · Undersköterska, akutmottagning
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3 w-3" />Kan inte ändras i efterhand
          </span>
        </div>
        <ol className="divide-y divide-border">
          {rows.map(r => (
            <li key={r.time + r.type} className="flex gap-4 px-5 py-4">
              <span className="w-12 flex-shrink-0 pt-0.5 font-mono text-xs tabular-nums text-muted-foreground">{r.time}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-sm font-medium">{r.type}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {r.actor === 'human' ? 'rekryterare' : 'ai'}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-muted-foreground">{r.detail}</p>
                {r.actor === 'human' && (
                  <p className="mt-2 rounded-md border-l-2 border-border bg-muted/50 px-3 py-2 text-[13px] leading-snug">
                    <span className="text-muted-foreground">Motivering:</span> {r.reason}
                  </p>
                )}
              </div>
              {r.actor === 'ai' && (
                <span className="hidden flex-shrink-0 self-start rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">{r.model}</span>
              )}
            </li>
          ))}
        </ol>
      </div>

      {/* Mänsklig kontroll: AI:n föreslår, rekryteraren beslutar */}
      <div className="panel flex flex-col p-6 sm:p-7 lg:col-span-2">
        <h3 className="text-lg font-semibold">Människan har alltid sista ordet</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          AI:n föreslår en poäng. Rekryteraren kan ändra den, men bara med en motivering, och både förslaget och ändringen sparas.
        </p>
        <div className="inset-surface mt-6 flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 p-4" aria-hidden>
          <div className="text-center">
            <p className="text-[11px] text-muted-foreground">AI föreslår</p>
            <p className="font-mono text-2xl tabular-nums">87</p>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <div className="text-center">
            <p className="text-[11px] text-muted-foreground">Du beslutar</p>
            <p className="font-mono text-2xl tabular-nums text-foreground">80</p>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground"><Lock className="h-3 w-3" />loggad</span>
        </div>
        <p className="mt-auto pt-5 text-xs text-muted-foreground">Enligt AI-förordningen artikel 12 (loggning) och 14 (mänsklig tillsyn).</p>
      </div>
    </div>
  )
}
