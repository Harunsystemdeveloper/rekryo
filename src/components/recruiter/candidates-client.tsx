'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog'
import { Loader2, Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { CandidateCrmPanel } from '@/components/recruiter/candidate-crm-panel'
import { InterviewScheduleButton } from '@/components/recruiter/interview-schedule-button'
import { InterviewScorecardPanel } from '@/components/recruiter/interview-scorecard-panel'
import { MatchBreakdownView } from '@/components/recruiter/match-breakdown-view'
import { matchLevel, matchLevelLabel } from '@/components/match/score-ring'
import { ScoreExplainer } from '@/components/match/score-explainer'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { InviteCandidateDialog } from '@/components/recruiter/invite-candidate-dialog'
import type { MatchBreakdown } from '@/types/database'

interface Candidate {
  id: string
  status: string
  match_score: number | null
  // AI:ns poäng när en rekryterare har justerat den (0032), annars null
  ai_match_score?: number | null
  match_breakdown: MatchBreakdown | null
  ai_summary: string | null
  skill_gaps: string[] | null
  interview_questions: string[] | null
  is_shortlisted: boolean
  seeker: { id: string; full_name: string | null; avatar_url: string | null; headline: string | null; location: string | null } | null
  cv: { skills: string[] | null; experience_years: number | null; ai_summary: string | null; languages: string[] | null; cv_url: string | null } | null
}

const statusOptions = [
  { value: 'pending', label: 'Ny' },
  { value: 'reviewed', label: 'Granskad' },
  { value: 'shortlisted', label: 'Shortlistad' },
  { value: 'accepted', label: 'Accepterad' },
  { value: 'rejected', label: 'Avvisad' },
]

// Base UI:s Select visar råvärdet i triggern ("pending", "all") om den inte får en
// tabell från värde till etikett via items.
const STATUS_ITEMS = Object.fromEntries(statusOptions.map(s => [s.value, s.label]))
const STATUS_FILTER_ITEMS = { all: 'Alla statusar', ...STATUS_ITEMS }
const EXPERIENCE_ITEMS: Record<string, string> = { all: 'All erfarenhet', '0': 'Ingen erfarenhet', '1-2': '1–2 år', '3-5': '3–5 år', '5-10': '6–10 år', '10+': 'Mer än 10 år' }

const LINK = 'rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2'

interface SuggestedProfile {
  id: string; full_name: string | null; avatar_url: string | null
  headline: string | null; location: string | null
  cv: { skills: string[] | null; experience_years: number | null } | null
  overlap: number
}

export function CandidatesClient({
  job,
  applications: initialApps,
  recruiterId,
  suggestedProfiles = [],
}: {
  job: { id: string; title: string; skills_required: string[] | null }
  applications: Candidate[]
  recruiterId: string
  suggestedProfiles?: SuggestedProfile[]
}) {
  const [apps, setApps] = useState(initialApps)
  const [matching, setMatching] = useState(false)
  const [search, setSearch] = useState('')
  const [filterExp, setFilterExp] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list')
  const [crmOpen, setCrmOpen] = useState(false)
  const [crmCandidate, setCrmCandidate] = useState<{ id: string; name: string } | null>(null)
  const [scorecardOpen, setScorecardOpen] = useState(false)
  const [scorecardCandidate, setScorecardCandidate] = useState<{ applicationId: string; seekerId: string; name: string; questions: string[] } | null>(null)
  const [expandedBreakdown, setExpandedBreakdown] = useState<Set<string>>(new Set())
  const [overrideOpen, setOverrideOpen] = useState(false)
  const [overrideApp, setOverrideApp] = useState<{ id: string; name: string; currentScore: number | null } | null>(null)
  const [overrideScore, setOverrideScore] = useState<number>(50)
  const [overrideReason, setOverrideReason] = useState('')
  const [overriding, setOverriding] = useState(false)
  const supabase = createClient()

  function openOverride(appId: string, name: string, currentScore: number | null) {
    setOverrideApp({ id: appId, name, currentScore })
    setOverrideScore(currentScore ?? 50)
    setOverrideReason('')
    setOverrideOpen(true)
  }

  async function submitOverride() {
    if (!overrideApp || overrideReason.length < 10) return
    setOverriding(true)
    const res = await fetch('/api/applications/override-score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        application_id: overrideApp.id,
        override_score: overrideScore,
        reason: overrideReason,
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error)
    } else {
      setApps(apps.map(a => a.id === overrideApp.id ? { ...a, match_score: overrideScore, ai_match_score: a.ai_match_score ?? a.match_score } : a))
      toast.success('Poängen är ändrad och loggad')
      setOverrideOpen(false)
    }
    setOverriding(false)
  }

  function openCrm(seekerId: string, name: string) {
    setCrmCandidate({ id: seekerId, name })
    setCrmOpen(true)
  }

  function openScorecard(applicationId: string, seekerId: string, name: string, questions: string[] | null) {
    setScorecardCandidate({ applicationId, seekerId, name, questions: questions ?? [] })
    setScorecardOpen(true)
  }

  function toggleBreakdown(appId: string) {
    setExpandedBreakdown(prev => {
      const next = new Set(prev)
      if (next.has(appId)) next.delete(appId)
      else next.add(appId)
      return next
    })
  }

  function exportCsv() {
    const headers = ['Namn', 'Titel', 'Plats', 'Erfarenhet (år)', 'Matchpoäng', 'Status', 'Shortlistad', 'Kompetenser', 'Saknar']
    const rows = filtered.map(a => [
      a.seeker?.full_name ?? '',
      a.seeker?.headline ?? '',
      a.seeker?.location ?? '',
      a.cv?.experience_years ?? '',
      a.match_score ?? '',
      a.status,
      a.is_shortlisted ? 'Ja' : 'Nej',
      (a.cv?.skills ?? []).join('; '),
      (a.skill_gaps ?? []).join('; '),
    ])
    const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kandidater-${job.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function runAiMatch() {
    setMatching(true)
    toast.info('Matchar kandidaterna')
    const res = await fetch('/api/ai/match-candidates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_id: job.id }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setMatching(false); return }
    toast.success(`${data.matches?.length ?? 0} kandidater är matchade`)
    // Reload page to get updated scores
    window.location.reload()
  }

  async function toggleShortlist(appId: string, isShortlisted: boolean) {
    if (isShortlisted) {
      await supabase.from('shortlist').delete().eq('application_id', appId).eq('recruiter_id', recruiterId)
      toast.success('Borttagen från shortlisten')
    } else {
      await supabase.from('shortlist').insert({ application_id: appId, recruiter_id: recruiterId })
      toast.success('Tillagd i shortlisten')
    }
    setApps(apps.map(a => a.id === appId ? { ...a, is_shortlisted: !isShortlisted } : a))
  }

  async function updateStatus(appId: string, status: string) {
    await fetch('/api/applications/update-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ application_id: appId, status }),
    })
    setApps(apps.map(a => a.id === appId ? { ...a, status } : a))
    toast.success('Status uppdaterad')
  }

  // En väntande ansökan räknas som granskad när kortet varit i bild i två sekunder, som
  // "ansökan visad" på andra plattformar. Kandidaten får samma notis som vid ett manuellt
  // statusbyte. Bara listvyn räknas, eftersom kanban-korten inte visar själva ansökan.
  const listRef = useRef<HTMLUListElement>(null)
  const markedReviewed = useRef(new Set<string>())
  const pendingIds = apps.filter(a => a.status === 'pending').map(a => a.id).join(',')

  async function markReviewed(appId: string) {
    if (markedReviewed.current.has(appId)) return
    markedReviewed.current.add(appId)
    const res = await fetch('/api/applications/update-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ application_id: appId, status: 'reviewed' }),
    })
    if (res.ok) {
      setApps(prev => prev.map(a => a.id === appId && a.status === 'pending' ? { ...a, status: 'reviewed' } : a))
    } else {
      markedReviewed.current.delete(appId)
    }
  }

  useEffect(() => {
    const list = listRef.current
    if (viewMode !== 'list' || !list || !pendingIds) return
    const timers = new Map<string, ReturnType<typeof setTimeout>>()
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).dataset.reviewId
        if (!id || markedReviewed.current.has(id)) continue
        if (entry.isIntersecting) {
          if (!timers.has(id)) timers.set(id, setTimeout(() => markReviewed(id), 2000))
        } else {
          clearTimeout(timers.get(id))
          timers.delete(id)
        }
      }
    }, { threshold: 0.6 })
    list.querySelectorAll<HTMLElement>('[data-review-id]').forEach(el => observer.observe(el))
    return () => {
      observer.disconnect()
      timers.forEach(clearTimeout)
    }
  }, [viewMode, pendingIds, filterStatus, filterExp, search])

  const scoredCount = apps.filter(a => a.match_score != null).length
  const required = new Set((job.skills_required ?? []).map(s => s.toLowerCase()))

  const filtered = apps.filter(app => {
    const seeker = app.seeker
    const matchSearch = !search ||
      seeker?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      app.cv?.skills?.some(s => s.toLowerCase().includes(search.toLowerCase())) ||
      seeker?.location?.toLowerCase().includes(search.toLowerCase())
    const exp = app.cv?.experience_years ?? 0
    const matchExp = filterExp === 'all' ||
      (filterExp === '0' && exp === 0) ||
      (filterExp === '1-2' && exp >= 1 && exp <= 2) ||
      (filterExp === '3-5' && exp >= 3 && exp <= 5) ||
      (filterExp === '5-10' && exp >= 6 && exp <= 10) ||
      (filterExp === '10+' && exp > 10)
    const matchStatus = filterStatus === 'all' || app.status === filterStatus
    return matchSearch && matchExp && matchStatus
  })

  const total = job.skills_required?.length || 1

  return (
    <div className="space-y-8">
      {/* Rubrik och verktyg */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <Link href="/recruiter/jobs" className={LINK}>Alla annonser</Link>
          <h1 className="mt-2 text-[1.75rem] font-medium tracking-[-0.02em]">{job.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>
              {apps.length} {apps.length === 1 ? 'kandidat' : 'kandidater'}
              {scoredCount > 0 && ` · ${scoredCount} AI-matchade`}
            </span>
            {scoredCount > 0 && <ScoreExplainer variant="recruiter" />}
          </p>
          {(job.skills_required?.length ?? 0) > 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              Krav: <span className="text-foreground">{job.skills_required!.join(', ')}</span>
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border p-0.5 text-sm" role="group" aria-label="Visningsläge">
            {(['list', 'kanban'] as const).map(mode => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                aria-pressed={viewMode === mode}
                className={`rounded-md px-3 py-1 focus-visible:outline-2 ${viewMode === mode ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {mode === 'list' ? 'Lista' : 'Tavla'}
              </button>
            ))}
          </div>
          {filtered.length > 0 && (
            <Button variant="outline" size="sm" onClick={exportCsv} className="hidden sm:flex">Exportera CSV</Button>
          )}
          <Button onClick={runAiMatch} disabled={matching || apps.length === 0}>
            {matching && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
            {matching ? 'Matchar' : scoredCount > 0 ? 'Matcha om' : 'AI-matcha'}
          </Button>
        </div>
      </div>

      {/* Förklaring innan första matchningen */}
      {apps.length > 0 && scoredCount === 0 && (
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Kandidaterna är inte matchade än. AI-matcha jämför varje kandidats kompetenser och erfarenhet med annonsens krav
          och ger en poäng 0–100 med motivering. Kandidatens namn skickas inte med i bedömningen.
        </p>
      )}

      {/* Filter */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input placeholder="Sök på namn, kompetens eller ort" value={search} onChange={e => setSearch(e.target.value)} className="pl-9" aria-label="Sök kandidater" />
        </div>
        <Select items={EXPERIENCE_ITEMS} value={filterExp} onValueChange={(v) => setFilterExp(v ?? 'all')}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Filtrera på erfarenhet"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(EXPERIENCE_ITEMS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select items={STATUS_FILTER_ITEMS} value={filterStatus} onValueChange={(v) => setFilterStatus(v ?? 'all')}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Filtrera på status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alla statusar</SelectItem>
            {statusOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Tavla per status */}
      {viewMode === 'kanban' && (
        <div className="-mx-4 overflow-x-auto px-4 pb-4">
          <div className="flex min-w-max gap-4">
            {statusOptions.map(col => {
              const colApps = filtered.filter(a => a.status === col.value)
              return (
                <section key={col.value} className="w-72 flex-shrink-0 rounded-xl bg-muted/40 p-3" aria-label={col.label}>
                  <div className="mb-3 flex items-baseline justify-between px-1">
                    <span className="text-sm font-medium">{col.label}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">{colApps.length}</span>
                  </div>
                  <div className="space-y-2">
                    {colApps.length === 0 && (
                      <p className="px-1 py-3 text-xs text-muted-foreground">Inga kandidater</p>
                    )}
                    {colApps.map(app => {
                      const seeker = app.seeker
                      const name = seeker?.full_name ?? 'Anonym'
                      return (
                        <div key={app.id} className="space-y-2.5 rounded-lg border bg-background p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{name}</p>
                              {seeker?.headline && <p className="truncate text-xs text-muted-foreground">{seeker.headline}</p>}
                            </div>
                            {app.match_score != null && (
                              <span className="text-sm font-semibold tabular-nums text-primary" aria-label={`Poäng ${app.match_score} av 100`}>{app.match_score}</span>
                            )}
                          </div>
                          <Select items={STATUS_ITEMS} value={app.status} onValueChange={v => v && updateStatus(app.id, v)}>
                            <SelectTrigger className="h-7 w-full text-xs" aria-label={`Status för ${name}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {statusOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <button
                            type="button"
                            onClick={() => toggleShortlist(app.id, app.is_shortlisted)}
                            aria-pressed={app.is_shortlisted}
                            className={`${LINK} text-xs ${app.is_shortlisted ? 'font-medium text-foreground' : ''}`}
                          >
                            {app.is_shortlisted ? 'Shortlistad' : 'Shortlista'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        </div>
      )}

      {/* Listvy */}
      {viewMode === 'list' && filtered.length === 0 ? (
        <p className="border-y py-8 text-sm text-muted-foreground">
          {apps.length === 0
            ? 'Ingen har sökt än. När någon söker dyker kandidaten upp här och kan AI-matchas.'
            : 'Inga kandidater passar filtret. Prova att rensa sökningen eller välja en annan status eller erfarenhetsnivå.'}
        </p>
      ) : viewMode === 'list' && (
        <ul ref={listRef} className="divide-y border-y">
          {filtered.map(app => {
            const seeker = app.seeker
            const name = seeker?.full_name ?? 'Anonym kandidat'
            const firstName = seeker?.full_name?.split(' ')[0]
            const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
            const level = app.match_score != null ? matchLevel(app.match_score) : null
            const skills = app.cv?.skills ?? []
            const matched = skills.filter(s => required.has(s.toLowerCase()))
            const other = skills.filter(s => !required.has(s.toLowerCase())).slice(0, Math.max(0, 6 - matched.length))
            const open = expandedBreakdown.has(app.id)
            const meta = [
              seeker?.location,
              app.cv?.experience_years != null ? `${app.cv.experience_years} års erfarenhet` : null,
              app.cv?.languages?.length ? app.cv.languages.slice(0, 2).join(', ') : null,
            ].filter(Boolean).join(' · ')
            return (
              <li key={app.id} data-review-id={app.status === 'pending' ? app.id : undefined} className="flex flex-col gap-4 py-6 sm:flex-row sm:gap-6">
                {/* Poäng */}
                <div className="flex-shrink-0 sm:w-28">
                  {app.match_score != null && level ? (
                    <>
                      <p className="text-2xl font-semibold tabular-nums text-primary">{app.match_score}</p>
                      <p className="text-xs text-muted-foreground">{matchLevelLabel[level]}</p>
                      {app.ai_match_score != null && (
                        <p className="mt-1 text-xs text-muted-foreground">Justerad av rekryterare. AI: {app.ai_match_score}</p>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">Ej matchad</p>
                  )}
                </div>

                {/* Kandidat */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10 flex-shrink-0">
                      <AvatarImage src={seeker?.avatar_url ?? ''} alt="" />
                      <AvatarFallback className="bg-muted text-xs text-foreground ring-1 ring-border">{initials}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-medium">{name}</h3>
                      {seeker?.headline && <p className="text-sm text-muted-foreground">{seeker.headline}</p>}
                      {(meta || app.is_shortlisted) && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {app.is_shortlisted && <span className="font-medium text-foreground">Shortlistad</span>}
                          {app.is_shortlisted && meta && ' · '}
                          {meta}
                        </p>
                      )}

                  {app.ai_summary && (
                    <p className="mt-3 max-w-3xl text-sm leading-relaxed">{app.ai_summary}</p>
                  )}

                  {(matched.length > 0 || other.length > 0) && (
                    <p className="mt-3 text-sm">
                      <span className="text-muted-foreground">Har </span>
                      {matched.map((s, i) => (
                        <span key={s}>
                          {i > 0 && ', '}
                          <span className="font-medium text-mint-foreground">{s}</span>
                        </span>
                      ))}
                      {matched.length > 0 && other.length > 0 && ', '}
                      <span className="text-muted-foreground">{other.join(', ')}</span>
                      {matched.length > 0 && <span className="sr-only">. Kompetenser i mint efterfrågas i annonsen.</span>}
                    </p>
                  )}
                  {app.skill_gaps && app.skill_gaps.length > 0 && (
                    <p className="mt-1 text-sm text-muted-foreground">Saknar {app.skill_gaps.slice(0, 4).join(', ')}</p>
                  )}

                  {app.match_breakdown && (
                    <div className="mt-3">
                      <button type="button" onClick={() => toggleBreakdown(app.id)} aria-expanded={open} className={LINK}>
                        {open ? 'Dölj motiveringen' : 'Visa motiveringen'}
                      </button>
                      {open && (
                        <div className="mt-3">
                          <MatchBreakdownView breakdown={app.match_breakdown} />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Åtgärder */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <Select items={STATUS_ITEMS} value={app.status} onValueChange={v => v && updateStatus(app.id, v)}>
                      <SelectTrigger className="h-8 w-36 text-xs" aria-label={`Status för ${name}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {statusOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <button
                      type="button"
                      onClick={() => toggleShortlist(app.id, app.is_shortlisted)}
                      aria-pressed={app.is_shortlisted}
                      className={LINK}
                    >
                      {app.is_shortlisted ? 'Ta bort från shortlist' : 'Shortlista'}
                    </button>
                    <Link href={`/messages?user=${seeker?.id}`} className={LINK}>
                      {firstName ? `Skriv till ${firstName}` : 'Skriv till kandidaten'}
                    </Link>
                    {app.cv?.cv_url && seeker?.id && (
                      <a href={`/api/cv/file?seeker=${seeker.id}`} target="_blank" rel="noopener noreferrer" className={LINK}>Visa CV</a>
                    )}
                    <InterviewScheduleButton applicationId={app.id} seekerId={seeker?.id ?? ''} />
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<button type="button" className={LINK} aria-label={`Fler åtgärder för ${name}`} />}>
                        Mer
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-52">
                        <DropdownMenuItem onClick={() => openCrm(seeker?.id ?? '', name)}>Anteckningar</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openScorecard(app.id, seeker?.id ?? '', name, app.interview_questions)}>Intervjuutvärdering</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openOverride(app.id, name, app.match_score)}>Justera AI-poäng</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* Föreslagna profiler: har inte sökt, men har valt att synas i talangpoolen */}
      {suggestedProfiles.length > 0 && (
        <section aria-labelledby="suggested-profiles">
          <h2 id="suggested-profiles" className="text-base font-medium">Har inte sökt, men har kompetenserna</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {suggestedProfiles.length} {suggestedProfiles.length === 1 ? 'person' : 'personer'} i talangpoolen har kompetenser som annonsen kräver
          </p>
          <ul className="mt-4 divide-y border-y">
            {suggestedProfiles.map(p => {
              const hits = (p.cv?.skills ?? []).filter(s => required.has(s.toLowerCase()))
              return (
                <li key={p.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{p.full_name ?? 'Anonym'}</p>
                    <p className="text-xs text-muted-foreground">
                      {[p.headline, p.location].filter(Boolean).join(' · ')}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Har {p.overlap} av {total} krav{hits.length > 0 && `: ${hits.join(', ')}`}
                    </p>
                  </div>
                  <InviteCandidateDialog
                    seekerId={p.id}
                    seekerName={p.full_name ?? 'Kandidat'}
                    jobs={[{ id: job.id, title: job.title }]}
                    trigger={<Button size="sm" variant="outline">Bjud in att söka</Button>}
                  />
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Mänsklig överprövning av AI-poängen, loggas (AI Act art. 14) */}
      <Dialog open={overrideOpen} onOpenChange={setOverrideOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Justera AI-poäng</DialogTitle>
            <DialogDescription>
              {overrideApp?.name} · AI-poäng {overrideApp?.currentScore ?? '–'}
              <br />
              <span className="text-xs">Enligt EU AI Act krävs att mänskliga beslut loggas när AI-bedömningar åsidosätts.</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label htmlFor="override-score" className="text-sm font-medium">Ny poäng, 0–100</label>
              <div className="flex items-center gap-3">
                <input
                  id="override-score"
                  type="range"
                  min={0}
                  max={100}
                  value={overrideScore}
                  onChange={e => setOverrideScore(Number(e.target.value))}
                  className="flex-1 accent-primary"
                />
                <span className="w-10 text-right text-lg font-medium tabular-nums">{overrideScore}</span>
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="override-reason" className="text-sm font-medium">Motivering</label>
              <Textarea
                id="override-reason"
                placeholder="t.ex. Kandidaten har relevant erfarenhet som inte framgår av CV:t"
                value={overrideReason}
                onChange={e => setOverrideReason(e.target.value)}
                rows={3}
                minLength={10}
              />
              <p className="text-xs tabular-nums text-muted-foreground">{overrideReason.length} av 500 tecken, minst 10</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOverrideOpen(false)}>Avbryt</Button>
            <Button onClick={submitOverride} disabled={overriding || overrideReason.length < 10}>
              {overriding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Spara och logga
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Anteckningar */}
      <Sheet open={crmOpen} onOpenChange={setCrmOpen}>
        <SheetContent className="w-[420px] overflow-y-auto sm:w-[480px]">
          <SheetHeader>
            <SheetTitle>Anteckningar</SheetTitle>
          </SheetHeader>
          {crmCandidate && (
            <div className="mt-4">
              <CandidateCrmPanel seekerId={crmCandidate.id} seekerName={crmCandidate.name} />
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Intervjuutvärdering */}
      <Sheet open={scorecardOpen} onOpenChange={setScorecardOpen}>
        <SheetContent className="w-[420px] overflow-y-auto sm:w-[480px]">
          <SheetHeader>
            <SheetTitle>Intervjuutvärdering</SheetTitle>
          </SheetHeader>
          {scorecardCandidate && (
            <div className="mt-4">
              <InterviewScorecardPanel
                applicationId={scorecardCandidate.applicationId}
                seekerId={scorecardCandidate.seekerId}
                seekerName={scorecardCandidate.name}
                suggestedQuestions={scorecardCandidate.questions}
              />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
