// Rekryos logga: två punkter förenade av ett streck, en match mellan två parter, och
// ordmärket i Geist. Platt och enfärgad i båda temana, samma i navbar och sidfot.
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-primary" fill="currentColor" aria-hidden>
        <circle cx="6" cy="12" r="4" />
        <circle cx="18" cy="12" r="4" />
        <rect x="6" y="11" width="12" height="2" />
      </svg>
      <span className="text-lg font-semibold tracking-tight text-foreground">Rekryo</span>
    </span>
  )
}
