'use client'

import { useState } from 'react'
import { Flag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

// "Anmäl annonsen": skyddar kandidater mot falska annonser. Anmälan går som mejl till den
// som driver Rekryo (/api/jobs/report).
export function ReportJob({ jobId }: { jobId: string }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  async function submit() {
    setState('sending')
    setError('')
    const res = await fetch('/api/jobs/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_id: jobId, reason }),
    }).catch(() => null)
    if (res?.ok) return setState('sent')
    const body = await res?.json().catch(() => null)
    setError(body?.error ?? 'Kunde inte skicka anmälan. Försök igen.')
    setState('idle')
  }

  if (state === 'sent') {
    return <p role="status" className="text-sm text-muted-foreground">Tack. Vi har fått anmälan och tittar på annonsen.</p>
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Flag className="h-3.5 w-3.5" aria-hidden /> Anmäl annonsen
      </button>
    )
  }

  return (
    <div className="max-w-xl space-y-2">
      <label htmlFor={`report-${jobId}`} className="text-sm font-medium">Vad verkar fel med annonsen?</label>
      <p className="text-xs text-muted-foreground">
        Till exempel att den ber om pengar, kontouppgifter eller känsliga uppgifter, eller att
        företaget inte verkar finnas.
      </p>
      <Textarea id={`report-${jobId}`} value={reason} onChange={e => setReason(e.target.value)} maxLength={1000} rows={3} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button size="sm" onClick={submit} disabled={state === 'sending' || reason.trim().length < 5}>
          {state === 'sending' ? 'Skickar…' : 'Skicka anmälan'}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Avbryt</Button>
      </div>
    </div>
  )
}
