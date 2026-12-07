'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Loader2 } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import type { InterviewSchedule } from '@/types/database'

interface Props {
  applicationId: string
  seekerId: string
}

export function InterviewScheduleButton({ applicationId, seekerId }: Props) {
  const [open, setOpen] = useState(false)
  const [schedule, setSchedule] = useState<InterviewSchedule | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [proposedTimes, setProposedTimes] = useState<string[]>([''])
  const [location, setLocation] = useState('')
  const [meetingLink, setMeetingLink] = useState('')
  const [notes, setNotes] = useState('')

  // Laddningsläget sätts när dialogen öppnas (i klickhanteraren) och hämtningen sker i
  // effekten med state i callbacken. ignore hindrar att ett sent svar skriver över.
  function openDialog() {
    setLoading(true)
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    let ignore = false
    fetch(`/api/interview-schedule?application_id=${applicationId}`)
      .then(res => res.json())
      .then(data => {
        if (ignore) return
        setSchedule(data.schedule)
        if (data.schedule) {
          setProposedTimes(data.schedule.proposed_times)
          setLocation(data.schedule.location ?? '')
          setMeetingLink(data.schedule.meeting_link ?? '')
          setNotes(data.schedule.notes ?? '')
        }
        setLoading(false)
      })
    return () => { ignore = true }
  }, [open, applicationId])

  async function save() {
    const validTimes = proposedTimes.filter(t => t.trim())
    if (validTimes.length === 0) { toast.error('Lägg till minst en tid'); return }
    setSaving(true)
    const res = await fetch('/api/interview-schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        application_id: applicationId,
        seeker_id: seekerId,
        proposed_times: validTimes,
        location: location || undefined,
        meeting_link: meetingLink || undefined,
        notes: notes || undefined,
      }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(typeof data.error === 'string' ? data.error : 'Något gick fel'); setSaving(false); return }
    setSchedule(data.schedule)
    setSaving(false)
    setOpen(false)
    toast.success('Förslaget på intervjutider är skickat')
  }

  async function cancel() {
    if (!schedule) return
    const res = await fetch('/api/interview-schedule', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cancel', id: schedule.id }),
    })
    if (!res.ok) { toast.error('Kunde inte avboka'); return }
    setSchedule(prev => prev ? { ...prev, status: 'cancelled' } : null)
    toast.success('Intervjun är avbokad')
  }

  const statusText = schedule ? {
    pending: 'väntar svar',
    confirmed: 'bekräftad',
    cancelled: 'avbokad',
    completed: 'genomförd',
  }[schedule.status] : null

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2"
      >
        {schedule && schedule.status !== 'cancelled' ? 'Intervju' : 'Boka intervju'}
        {statusText && schedule?.status !== 'cancelled' && `, ${statusText}`}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Boka intervju</DialogTitle>
            <DialogDescription>
              Föreslå upp till tre tider. Kandidaten får en notis om förslaget.
            </DialogDescription>
          </DialogHeader>

          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <div className="space-y-4">
              {schedule?.status === 'confirmed' && schedule.confirmed_time && (
                <div className="border-l-2 border-mint pl-3">
                  <p className="text-sm font-medium">Bekräftad tid</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {new Date(schedule.confirmed_time).toLocaleDateString('sv-SE', {
                      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                      hour: '2-digit', minute: '2-digit'
                    })}
                  </p>
                </div>
              )}

              {/* Föreslagna tider */}
              <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-medium">Föreslagna tider</legend>
                {proposedTimes.map((t, i) => (
                  <div key={i} className="flex gap-2">
                    <Input
                      type="datetime-local"
                      value={t}
                      onChange={e => {
                        const next = [...proposedTimes]
                        next[i] = e.target.value
                        setProposedTimes(next)
                      }}
                      aria-label={`Tid ${i + 1}`}
                      className="flex-1 text-sm"
                    />
                    {proposedTimes.length > 1 && (
                      <button
                        type="button"
                        className="flex-shrink-0 rounded px-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2"
                        onClick={() => setProposedTimes(prev => prev.filter((_, idx) => idx !== i))}
                        aria-label={`Ta bort tid ${i + 1}`}
                      >
                        Ta bort
                      </button>
                    )}
                  </div>
                ))}
                {proposedTimes.length < 3 && (
                  <button
                    type="button"
                    className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2"
                    onClick={() => setProposedTimes(prev => [...prev, ''])}
                  >
                    Lägg till en tid
                  </button>
                )}
              </fieldset>

              <div className="space-y-2">
                <Label htmlFor="interview-location">Plats</Label>
                <Input
                  id="interview-location"
                  placeholder="t.ex. Teams eller kontoret i Göteborg"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  className="text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="interview-link">Möteslänk <span className="font-normal text-muted-foreground">(valfritt)</span></Label>
                <Input
                  id="interview-link"
                  placeholder="https://"
                  value={meetingLink}
                  onChange={e => setMeetingLink(e.target.value)}
                  className="text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="interview-notes">Meddelande till kandidaten <span className="font-normal text-muted-foreground">(valfritt)</span></Label>
                <Textarea
                  id="interview-notes"
                  placeholder="t.ex. Vi vill gärna höra mer om ditt senaste projekt"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="text-sm min-h-16 resize-none"
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            {schedule && schedule.status !== 'cancelled' && (
              <Button variant="outline" size="sm" onClick={cancel} className="text-destructive hover:text-destructive">
                Avboka
              </Button>
            )}
            <Button onClick={save} disabled={saving} className="flex-1">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {schedule && schedule.status !== 'cancelled' ? 'Uppdatera' : 'Skicka förslaget'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
