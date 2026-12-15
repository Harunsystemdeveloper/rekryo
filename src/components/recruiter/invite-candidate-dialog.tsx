'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { AI_ASSISTED_NOTE } from '@/lib/ai-label'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface Props {
  seekerId: string
  seekerName: string
  jobs: { id: string; title: string }[]
  trigger?: React.ReactNode
}

// Två steg: AI:n skriver ett förslag, rekryteraren läser och kan ändra det, och först då
// skickas meddelandet i rekryterarens namn. AI:n föreslår, människan bestämmer.
export function InviteCandidateDialog({ seekerId, seekerName, jobs, trigger }: Props) {
  const [open, setOpen] = useState(false)
  const [jobId, setJobId] = useState(jobs.length === 1 ? jobs[0].id : '')
  const [draft, setDraft] = useState<string | null>(null)
  const [drafting, setDrafting] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const firstName = seekerName.split(' ')[0]
  // Base UI:s Select visar värdet (annonsens id) om den inte får veta etiketterna
  const jobItems = Object.fromEntries(jobs.map(j => [j.id, j.title]))

  async function post(body: Record<string, string>) {
    const res = await fetch('/api/candidate-invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_id: jobId, seeker_id: seekerId, ...body }),
    })
    const data = await res.json()
    return { ok: res.ok, data }
  }

  async function writeDraft() {
    if (!jobId) return
    setDrafting(true)
    const { ok, data } = await post({})
    setDrafting(false)
    if (!ok) {
      toast.error('Kunde inte skriva ett förslag', { description: typeof data.error === 'string' ? data.error : undefined })
      return
    }
    setDraft(data.draft)
  }

  async function send() {
    if (!jobId || !draft?.trim()) return
    setSending(true)
    const { ok, data } = await post({ message: draft.trim() })
    setSending(false)
    if (!ok) {
      toast.error('Kunde inte skicka inbjudan', { description: typeof data.error === 'string' ? data.error : undefined })
      return
    }
    setSent(true)
    toast.success(`Inbjudan skickad till ${firstName}`)
  }

  function reset() {
    setJobId(jobs.length === 1 ? jobs[0].id : '')
    setDraft(null)
    setSent(false)
  }

  return (
    <Dialog open={open} onOpenChange={v => { setOpen(v); if (!v) reset() }}>
      {trigger ? (
        <div onClick={() => setOpen(true)}>{trigger}</div>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          Bjud in till jobb
        </Button>
      )}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Bjud in {firstName} att söka</DialogTitle>
          <DialogDescription>
            AI:n skriver ett förslag utifrån kandidatens kompetenser och annonsens krav. Du kan ändra det innan du
            skickar, och meddelandet skickas från dig.
          </DialogDescription>
        </DialogHeader>

        {sent ? (
          <div className="space-y-2">
            <p className="text-sm">Skickat till {seekerName}. Konversationen finns under Meddelanden.</p>
            <p className="whitespace-pre-wrap border-l-2 border-border pl-3 text-sm text-muted-foreground">{draft}</p>
          </div>
        ) : (
          <div className="space-y-4 py-1">
            <div className="space-y-2">
              <Label>Annons</Label>
              <Select items={jobItems} value={jobId} onValueChange={v => { setJobId(v ?? ''); setDraft(null) }}>
                <SelectTrigger className="w-full" aria-label="Annons"><SelectValue placeholder="Välj annons" /></SelectTrigger>
                <SelectContent>
                  {jobs.map(j => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {draft !== null && (
              <div className="space-y-2">
                <Label htmlFor="invite-message">Meddelande</Label>
                <Textarea
                  id="invite-message"
                  rows={8}
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  maxLength={2000}
                />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">Läs igenom innan du skickar. Texten skickas som den står här, med raden &quot;{AI_ASSISTED_NOTE}&quot; sist, eftersom den började som ett förslag från AI:n.</p>
                  <button
                    type="button"
                    onClick={writeDraft}
                    disabled={drafting}
                    className="flex-shrink-0 rounded text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 disabled:opacity-50"
                  >
                    {drafting ? 'Skriver' : 'Skriv ett nytt förslag'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          {sent ? (
            <Button onClick={() => setOpen(false)}>Stäng</Button>
          ) : draft === null ? (
            <Button onClick={writeDraft} disabled={!jobId || drafting}>
              {drafting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {drafting ? 'Skriver förslag' : 'Skriv förslag'}
            </Button>
          ) : (
            <Button onClick={send} disabled={!draft.trim() || sending || drafting}>
              {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {sending ? 'Skickar' : 'Skicka'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
