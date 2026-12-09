import Link from 'next/link'
import { describePreferences, type PreferenceFields } from '@/lib/preferences'

// Bekräftelse i chatten när coachen har sparat preferenser
export function ChatPreferencesCard({ preferences }: { preferences: PreferenceFields }) {
  const rows = describePreferences(preferences)
  return (
    <div className="mt-3 border-l-2 border-border pl-4 text-sm">
      <p className="font-medium">Sparade preferenser</p>
      {rows.length ? (
        <dl className="mt-1.5 grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1">
          {rows.map(r => (
            <div key={r.label} className="contents">
              <dt className="text-muted-foreground">{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-1 text-muted-foreground">Inga preferenser sparade.</p>
      )}
      <Link href="/seeker/preferences" className="mt-2 inline-block rounded text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2">
        Ändra
      </Link>
    </div>
  )
}
