// Delas av formulären för att skapa och redigera en annons (och fler formulär framåt).

export function Optional() {
  return <span className="font-normal text-muted-foreground">(valfritt)</span>
}

// Ett avsnitt i formuläret: nummer, rubrik och förklaring i en smal vänsterspalt, fälten
// till höger. Strukturen kommer från linjen ovanför, inte från en låda runt fälten.
export function FormSection({
  number,
  title,
  description,
  children,
}: {
  number?: number
  title: string
  description: string
  children: React.ReactNode
}) {
  const id = `section-${title.toLowerCase().replace(/[^a-zåäö0-9]+/g, '-')}`
  return (
    <section aria-labelledby={id} className="grid gap-6 border-t py-8 lg:grid-cols-[13rem_1fr] lg:gap-12">
      <div>
        {number != null && <p className="text-xs tabular-nums text-muted-foreground">{number}</p>}
        <h2 id={id} className={`${number != null ? 'mt-1 ' : ''}text-base font-medium`}>{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  )
}

// Vald kompetens med en textknapp för att ta bort den
export function SkillList({ skills, onRemove }: { skills: string[]; onRemove: (skill: string) => void }) {
  if (skills.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-1.5 pt-1" aria-label="Valda kompetenser">
      {skills.map(s => (
        <li key={s} className="flex items-center gap-1 rounded-md bg-muted py-0.5 pl-2 pr-1 text-sm">
          {s}
          <button
            type="button"
            onClick={() => onRemove(s)}
            className="rounded px-1 text-muted-foreground hover:text-foreground focus-visible:outline-2"
            aria-label={`Ta bort ${s}`}
          >
            ×
          </button>
        </li>
      ))}
    </ul>
  )
}

// Base UI:s Select visar värdet ("hybrid", "3-5") om den inte får veta etiketterna
export const WORK_TYPE_ITEMS = { remote: 'Distans', hybrid: 'Hybrid', 'on-site': 'På plats' }
export const EXPERIENCE_ITEMS = {
  ingen: 'Ingen erfarenhet krävs',
  '1-2': '1–2 års erfarenhet',
  '3-5': '3–5 års erfarenhet',
  '5-10': '5–10 års erfarenhet',
  '10+': '10+ års erfarenhet',
  chef: 'Chefsroll / Ledare',
  executive: 'Ledningsgrupp / C-nivå',
}
export const JOB_STATUS_ITEMS = { active: 'Aktiv', paused: 'Pausad', closed: 'Stängd' }
