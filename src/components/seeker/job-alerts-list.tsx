'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { describeAlert, type JobAlert } from '@/lib/job-alerts'
import { formatShortDate } from '@/lib/utils'

const LINK = 'rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 disabled:opacity-50'

// Kandidatens jobbevakningar: pausa, återuppta eller ta bort. Nya skapas i karriärcoachen.
export function JobAlertsList({ initial }: { initial: JobAlert[] }) {
  const [alerts, setAlerts] = useState(initial)
  const [busy, setBusy] = useState<string | null>(null)

  async function call(method: 'PATCH' | 'DELETE', body: Record<string, unknown>) {
    const res = await fetch('/api/job-alerts', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) toast.error(typeof data.error === 'string' ? data.error : 'Något gick fel')
    return res.ok
  }

  async function toggle(a: JobAlert) {
    setBusy(a.id)
    if (await call('PATCH', { id: a.id, active: !a.active })) {
      setAlerts(prev => prev.map(x => x.id === a.id ? { ...x, active: !a.active } : x))
    }
    setBusy(null)
  }

  async function remove(a: JobAlert) {
    setBusy(a.id)
    if (await call('DELETE', { id: a.id })) setAlerts(prev => prev.filter(x => x.id !== a.id))
    setBusy(null)
  }

  if (alerts.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Du har inga bevakningar. Be{' '}
        <Link href="/seeker/coach" className="font-medium text-foreground underline-offset-4 hover:underline">karriärcoachen</Link>
        {' '}om en, till exempel &rdquo;mejla mig nya frontendjobb i Göteborg varje måndag&rdquo;.
      </p>
    )
  }

  return (
    <ul className="divide-y border-y">
      {alerts.map(a => (
        <li key={a.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className={`text-sm ${a.active ? '' : 'text-muted-foreground'}`}>{describeAlert(a)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {a.active ? 'Aktiv' : 'Pausad'}
              {a.last_sent_at && ` · Senast skickad ${formatShortDate(a.last_sent_at)}`}
            </p>
          </div>
          <div className="flex flex-shrink-0 items-center gap-5">
            <button type="button" className={LINK} onClick={() => toggle(a)} disabled={busy === a.id}>
              {a.active ? 'Pausa' : 'Återuppta'}
            </button>
            <button type="button" className={`${LINK} hover:text-destructive`} onClick={() => remove(a)} disabled={busy === a.id}>
              Ta bort
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
