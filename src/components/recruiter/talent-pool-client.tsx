'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Search, X } from 'lucide-react'
import { InviteCandidateDialog } from '@/components/recruiter/invite-candidate-dialog'

interface Candidate {
  seeker_id: string
  skills: string[] | null
  experience_years: number | null
  education: string | null
  languages: string[] | null
  ai_summary: string | null
  last_analyzed_at: string | null
  seeker: {
    id: string
    full_name: string | null
    avatar_url: string | null
    headline: string | null
    bio: string | null
    location: string | null
    website: string | null
    created_at: string
  } | null
}

// Base UI:s Select visar värdet om den inte får veta etiketterna
const EXPERIENCE_ITEMS: Record<string, string> = {
  all: 'Alla nivåer', '0': 'Ingen erfarenhet', '1-2': '1–2 år', '3-5': '3–5 år', '5-10': '6–10 år', '10+': 'Mer än 10 år',
}

interface RecruiterJob {
  id: string
  title: string
  skills_required: string[] | null
}

export function TalentPoolClient({
  candidates,
  recruiterJobs,
}: {
  candidates: Candidate[]
  recruiterJobs: RecruiterJob[]
}) {
  const [search, setSearch] = useState('')
  const [filterExp, setFilterExp] = useState('all')
  const [filterLocation, setFilterLocation] = useState('all')
  const [filterJob, setFilterJob] = useState('all')
  const [skillSearch, setSkillSearch] = useState('')

  const selectedJob = recruiterJobs.find(j => j.id === filterJob)

  const locations = useMemo(() => {
    const locs = candidates
      .map(c => c.seeker?.location)
      .filter((l): l is string => !!l)
    return [...new Set(locs)].sort()
  }, [candidates])

  const filtered = useMemo(() => {
    return candidates
      .map(c => {
        let matchPct: number | null = null
        if (selectedJob?.skills_required?.length) {
          const overlap = (c.skills ?? []).filter(s =>
            selectedJob.skills_required!.includes(s)
          ).length
          matchPct = Math.round((overlap / selectedJob.skills_required.length) * 100)
        }
        return { ...c, matchPct }
      })
      .filter(c => {
        const name = c.seeker?.full_name?.toLowerCase() ?? ''
        const headline = c.seeker?.headline?.toLowerCase() ?? ''
        const skills = (c.skills ?? []).map(s => s.toLowerCase())
        const loc = c.seeker?.location?.toLowerCase() ?? ''

        const q = search.toLowerCase()
        const matchSearch = !q ||
          name.includes(q) ||
          headline.includes(q) ||
          skills.some(s => s.includes(q)) ||
          loc.includes(q)

        const matchSkill = !skillSearch ||
          skills.some(s => s.toLowerCase().includes(skillSearch.toLowerCase()))

        const exp = c.experience_years ?? 0
        const matchExp = filterExp === 'all' ||
          (filterExp === '0' && exp === 0) ||
          (filterExp === '1-2' && exp >= 1 && exp <= 2) ||
          (filterExp === '3-5' && exp >= 3 && exp <= 5) ||
          (filterExp === '5-10' && exp >= 6 && exp <= 10) ||
          (filterExp === '10+' && exp > 10)

        const matchLoc = filterLocation === 'all' ||
          c.seeker?.location === filterLocation

        const matchJob = filterJob === 'all' ||
          (c.matchPct !== null && c.matchPct > 0)

        return matchSearch && matchSkill && matchExp && matchLoc && matchJob
      })
      .sort((a, b) => {
        if (filterJob !== 'all' && a.matchPct !== null && b.matchPct !== null) {
          return b.matchPct - a.matchPct
        }
        return new Date(b.last_analyzed_at ?? 0).getTime() - new Date(a.last_analyzed_at ?? 0).getTime()
      })
  }, [candidates, search, skillSearch, filterExp, filterLocation, filterJob, selectedJob])

  const activeFilters = [filterExp !== 'all', filterLocation !== 'all', filterJob !== 'all', !!skillSearch].filter(Boolean).length
  const locationItems = useMemo(() => ({ all: 'Alla orter', ...Object.fromEntries(locations.map(l => [l, l])) }), [locations])
  const jobItems = useMemo(() => ({ all: 'Ingen annons vald', ...Object.fromEntries(recruiterJobs.map(j => [j.id, j.title])) }), [recruiterJobs])

  function clearFilters() {
    setFilterExp('all'); setFilterLocation('all'); setFilterJob('all'); setSkillSearch('')
  }

  const chip = 'flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs hover:bg-muted/70'

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Talangpool</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {candidates.length} {candidates.length === 1 ? 'kandidat' : 'kandidater'} som har valt att synas för rekryterare
        </p>
      </div>

      {/* Filter direkt på sidan, samma mönster som jobblistan */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            aria-label="Sök kandidater"
            placeholder="Sök namn, titel, kompetens eller ort"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="h-11 pl-10 text-[15px]"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Matcha mot annons</span>
            <Select items={jobItems} value={filterJob} onValueChange={v => setFilterJob(v ?? 'all')}>
              <SelectTrigger className="h-9 w-full" aria-label="Matcha mot annons"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Ingen annons vald</SelectItem>
                {recruiterJobs.map(j => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Erfarenhet</span>
            <Select items={EXPERIENCE_ITEMS} value={filterExp} onValueChange={v => setFilterExp(v ?? 'all')}>
              <SelectTrigger className="h-9 w-full" aria-label="Erfarenhet"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(EXPERIENCE_ITEMS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Ort</span>
            <Select items={locationItems} value={filterLocation} onValueChange={v => setFilterLocation(v ?? 'all')}>
              <SelectTrigger className="h-9 w-full" aria-label="Ort"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alla orter</SelectItem>
                {locations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="skill-filter" className="mb-1.5 block text-xs font-medium text-muted-foreground">Kompetens</label>
            <Input id="skill-filter" placeholder="t.ex. Bokföring" value={skillSearch} onChange={e => setSkillSearch(e.target.value)} className="h-9" />
          </div>
        </div>
      </div>

      {/* Resultatrad med aktiva filter som kan tas bort ett och ett */}
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-1 text-sm text-muted-foreground" aria-live="polite">
          Visar <span className="font-medium text-foreground">{filtered.length}</span> av {candidates.length}
        </p>
        {filterJob !== 'all' && selectedJob && (
          <button type="button" onClick={() => setFilterJob('all')} className={chip} aria-label="Ta bort matchning mot annons">
            Matchar {selectedJob.title} <X className="h-3 w-3" aria-hidden />
          </button>
        )}
        {filterExp !== 'all' && (
          <button type="button" onClick={() => setFilterExp('all')} className={chip} aria-label="Ta bort filtret för erfarenhet">
            {EXPERIENCE_ITEMS[filterExp]} <X className="h-3 w-3" aria-hidden />
          </button>
        )}
        {filterLocation !== 'all' && (
          <button type="button" onClick={() => setFilterLocation('all')} className={chip} aria-label="Ta bort filtret för ort">
            {filterLocation} <X className="h-3 w-3" aria-hidden />
          </button>
        )}
        {skillSearch && (
          <button type="button" onClick={() => setSkillSearch('')} className={chip} aria-label="Ta bort kompetensfiltret">
            {skillSearch} <X className="h-3 w-3" aria-hidden />
          </button>
        )}
        {activeFilters > 0 && (
          <button type="button" onClick={clearFilters} className="text-xs font-medium text-primary hover:underline">
            Rensa alla
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="border-y py-8 text-sm text-muted-foreground">
          {candidates.length === 0
            ? 'Ingen jobbsökare har valt att synas i talangpoolen än.'
            : 'Inga kandidater passar alla filter. Prova att ta bort något av dem.'}
        </p>
      ) : (
        <ul className="divide-y border-y">
          {filtered.map(c => {
            const seeker = Array.isArray(c.seeker) ? c.seeker[0] : c.seeker
            if (!seeker) return null
            const initials = seeker.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) ?? '?'
            const firstName = seeker.full_name?.split(' ')[0]
            const skills = c.skills ?? []
            const jobSkills = selectedJob?.skills_required ?? []
            const matchedCount = jobSkills.length > 0 ? skills.filter(s => jobSkills.includes(s)).length : 0
            // Med en vald annons visas de kompetenser som matchar först
            const ordered = jobSkills.length > 0
              ? [...skills.filter(s => jobSkills.includes(s)), ...skills.filter(s => !jobSkills.includes(s))]
              : skills
            const skillsToShow = ordered.slice(0, 6)
            const extraSkills = skills.length - skillsToShow.length
            const meta = [
              seeker.location,
              c.experience_years != null ? `${c.experience_years} års erfarenhet` : null,
              c.education ? c.education.split('\n')[0].slice(0, 40) : null,
              c.languages && c.languages.length > 0 ? c.languages.slice(0, 2).join(', ') : null,
            ].filter(Boolean).join(' · ')

            return (
              <li key={c.seeker_id} className="flex flex-col gap-4 py-6 sm:flex-row sm:gap-5">
                <Avatar className="hidden h-10 w-10 flex-shrink-0 sm:flex">
                  <AvatarImage src={seeker.avatar_url ?? ''} />
                  <AvatarFallback className="bg-muted text-xs text-foreground ring-1 ring-border">{initials}</AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-medium">{seeker.full_name ?? 'Anonym kandidat'}</h2>
                  {seeker.headline && <p className="text-sm text-muted-foreground">{seeker.headline}</p>}
                  {meta && <p className="mt-1 text-xs text-muted-foreground">{meta}</p>}

                  {c.ai_summary && (
                    <p className="mt-3 line-clamp-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{c.ai_summary}</p>
                  )}

                  {skills.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Kompetenser">
                      {skillsToShow.map(s => {
                        const hit = jobSkills.includes(s)
                        return (
                          <li key={s} className={`rounded-md px-2 py-0.5 text-xs ${hit ? 'bg-mint/10 font-medium text-mint-foreground' : 'bg-muted text-muted-foreground'}`}>
                            {s}{hit && <span className="sr-only">, efterfrågas i annonsen</span>}
                          </li>
                        )
                      })}
                      {extraSkills > 0 && <li className="px-1 py-0.5 text-xs text-muted-foreground">och {extraSkills} till</li>}
                    </ul>
                  )}
                  {selectedJob && jobSkills.length > 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Har {matchedCount} av {jobSkills.length} kompetenser i {selectedJob.title}
                    </p>
                  )}
                </div>

                <div className="flex flex-shrink-0 flex-wrap items-start gap-2 sm:flex-col sm:items-end">
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/messages?user=${seeker.id}`}>{firstName ? `Skriv till ${firstName}` : 'Skriv till kandidaten'}</Link>
                  </Button>
                  {recruiterJobs.length > 0 && (
                    <InviteCandidateDialog
                      seekerId={seeker.id}
                      seekerName={seeker.full_name ?? 'Kandidat'}
                      jobs={recruiterJobs}
                    />
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
