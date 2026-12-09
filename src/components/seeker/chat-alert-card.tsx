'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { describeAlert } from '@/lib/job-alerts'

export interface AlertProposal { weekday: number; query: string | null; location: string | null; status?: 'created' }

// Förslag på jobbevakning i chatten. Ingenting skapas förrän kandidaten klickar.
export function ChatAlertCard({ proposal, onCreated }: { proposal: AlertProposal; onCreated: () => void }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const created = proposal.status === 'created'

  async function create() {
    setSaving(true)
    setError(null)
    const res = await fetch('/api/job-alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weekday: proposal.weekday, query: proposal.query, location: proposal.location }),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) {
      setError(typeof data.error === 'string' ? data.error : 'Bevakningen kunde inte startas.')
      return
    }
    onCreated()
  }

  return (
    <div className="mt-3 border-l-2 border-border pl-4 text-sm">
      <p className="font-medium">Jobbevakning</p>
      <p className="mt-1">{describeAlert(proposal)}</p>
      <p className="mt-1 text-muted-foreground">Mejl med högst fem nya jobb som passar. Inget mejl om inget nytt passar.</p>
      {created ? (
        <p className="mt-3">
          Bevakningen är startad.{' '}
          <Link href="/seeker/preferences" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Hantera bevakningar</Link>
        </p>
      ) : (
        <div className="mt-3 flex items-center gap-4">
          <Button size="sm" onClick={create} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
            Starta bevakning
          </Button>
          {error && <span className="text-sm text-destructive" role="alert">{error}</span>}
        </div>
      )}
    </div>
  )
}
