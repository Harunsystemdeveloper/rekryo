'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

// Kandidatens rätt att få AI-bedömningen granskad av en människa. Samma dämpade textlänk
// som Återkalla, så att den inte tar över radens huvudåtgärd.
export function RequestReviewButton({ applicationId, requested }: { applicationId: string; requested: boolean }) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  if (requested) {
    return <span className="text-sm text-muted-foreground">Mänsklig granskning begärd</span>
  }

  const link = 'rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2'

  if (!open) {
    return (
      <button type="button" className={link} onClick={() => setOpen(true)}>
        Begär mänsklig granskning
      </button>
    )
  }

  async function submit() {
    setLoading(true)
    const res = await fetch('/api/applications/request-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ application_id: applicationId, note: note.trim() || undefined }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      toast.error(data.error ?? 'Kunde inte skicka begäran')
      setLoading(false)
      return
    }
    toast.success('Rekryteraren har fått din begäran')
    router.refresh()
  }

  return (
    <div className="w-full max-w-xl space-y-2">
      <p className="text-sm text-muted-foreground">
        Rekryteraren får en notis och ombeds gå igenom ansökan själv, utan att utgå från AI-poängen.
        Du kan förklara vad du tycker att bedömningen missar.
      </p>
      <Textarea
        value={note}
        onChange={e => setNote(e.target.value)}
        maxLength={1000}
        rows={3}
        placeholder="Frivilligt"
        aria-label="Meddelande till rekryteraren"
      />
      <div className="flex items-center gap-3">
        <Button size="sm" onClick={submit} disabled={loading}>
          {loading ? 'Skickar' : 'Skicka begäran'}
        </Button>
        <button type="button" className={link} onClick={() => setOpen(false)} disabled={loading}>
          Avbryt
        </button>
      </div>
    </div>
  )
}
