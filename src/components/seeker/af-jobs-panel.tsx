'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { matchLevel, matchLevelLabel } from '@/components/match/score-ring'
import { ScoreExplainer } from '@/components/match/score-explainer'
import { formatShortDate } from '@/lib/utils'
import type { ExternalJob } from '@/lib/jobtech'
import type { ExternalJobMatch } from '@/lib/ai/claude'

type Job = ExternalJob & { overlap: number }

const BATCH = 10
const SCORE_CACHE_KEY = 'rekryo:af-scores'
const LINK = 'rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2'

// Bedömningar sparas bara i fliken (sessionStorage), så att samma annons inte bedöms igen
// när kandidaten byter vy eller söker om. Inget av det når servern eller rekryterare.
function readCache(): Record<string, ExternalJobMatch> {
  try {
    return JSON.parse(sessionStorage.getItem(SCORE_CACHE_KEY) ?? '{}')
  } catch {
    return {}
  }
}
function writeCache(scores: Record<string, ExternalJobMatch>) {
  try {
    sessionStorage.setItem(SCORE_CACHE_KEY, JSON.stringify(scores))
  } catch {
    // full eller blockerad lagring, bedömningen görs då om nästa gång
  }
}

export function AfJobsPanel({ defaultQuery, hasCv }: { defaultQuery: string; hasCv: boolean }) {
  const [query, setQuery] = useState(defaultQuery)
  const [searched, setSearched] = useState('')
  const [jobs, setJobs] = useState<Job[] | null>(null)
  const [total, setTotal] = useState(0)
  const [scores, setScores] = useState<Record<string, ExternalJobMatch>>({})
  const [loading, setLoading] = useState(false)
  const [scoring, setScoring] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<Set<string>>(new Set())

  async function post(body: Record<string, unknown>) {
    const res = await fetch('/api/external-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, data }
  }

  async function scoreBatch(q: string, list: Job[], known: Record<string, ExternalJobMatch>) {
    const ids = list.filter(j => !known[j.id]).slice(0, BATCH).map(j => j.id)
    if (ids.length === 0 || !hasCv) return
    setScoring(true)
    const { ok, data } = await post({ q, score_ids: ids })
    setScoring(false)
    if (!ok) {
      setError(typeof data.error === 'string' ? data.error : 'Bedömningen misslyckades. Försök igen.')
      return
    }
    const next = { ...known }
    for (const m of data.matches as ExternalJobMatch[]) next[m.job_id] = m
    setScores(next)
    writeCache(next)
  }

  async function search(q: string) {
    const term = q.trim()
    if (term.length < 2) return
    setLoading(true)
    setError(null)
    setOpen(new Set())
    const { ok, data } = await post({ q: term })
    setLoading(false)
    if (!ok) {
      setJobs(null)
      setError(typeof data.error === 'string' ? data.error : 'Sökningen misslyckades. Försök igen.')
      return
    }
    setSearched(term)
    setJobs(data.jobs)
    setTotal(data.total)
    // Bara de tio översta bedöms direkt, och bara de som inte redan är bedömda i fliken.
    // Resten bedöms först när kandidaten ber om det, så att en omladdning inte kostar en ny omgång.
    await scoreBatch(term, (data.jobs as Job[]).slice(0, BATCH), readCache())
  }

  // Första sökningen görs med kandidatens titel eller kompetenser, så att listan inte är tom.
  // Den startas efter monteringen (sessionStorage finns bara i webbläsaren), och städningen
  // gör att Strict Modes dubbla montering bara ger en sökning.
  useEffect(() => {
    const t = setTimeout(() => {
      setScores(readCache())
      if (defaultQuery.trim().length >= 2) search(defaultQuery)
    }, 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function toggle(id: string) {
    setOpen(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Bedömda annonser först, efter poäng. Övriga i förrangordningens ordning.
  const sorted = jobs
    ? [...jobs.filter(j => scores[j.id]).sort((a, b) => scores[b.id].score - scores[a.id].score), ...jobs.filter(j => !scores[j.id])]
    : []
  const unscored = jobs ? jobs.filter(j => !scores[j.id]).length : 0

  return (
    <div className="space-y-6">
      <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
        Jobb från Arbetsförmedlingens Platsbanken, bedömda mot din profil i Rekryo. Du ansöker hos arbetsgivaren.{' '}
        <ScoreExplainer variant="external" className="align-middle" />
      </p>

      <form
        onSubmit={e => { e.preventDefault(); search(query) }}
        className="flex flex-col gap-3 sm:flex-row"
        role="search"
      >
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            aria-label="Sök jobb hos Arbetsförmedlingen"
            placeholder="Yrke, kompetens eller ort"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="h-11 pl-10 text-[15px]"
          />
        </div>
        <Button type="submit" className="h-11" disabled={loading || query.trim().length < 2}>
          {loading ? 'Söker' : 'Sök'}
        </Button>
      </form>

      {!hasCv && (
        <p className="text-sm text-muted-foreground">
          Du kan söka, men för att få en bedömning behöver Rekryo ditt CV.{' '}
          <Link href="/seeker/profile" className="font-medium text-foreground underline-offset-4 hover:underline">Ladda upp CV</Link>
        </p>
      )}

      {error && <p className="border-l-2 border-amber-500 pl-3 text-sm" role="alert">{error}</p>}

      {jobs && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {total.toLocaleString('sv-SE')} annonser för &rdquo;{searched}&rdquo;
          {total > jobs.length && `, de ${jobs.length} mest relevanta visas`}
          {scoring && ' · bedömer'}
        </p>
      )}

      {jobs && jobs.length === 0 && (
        <p className="border-y py-8 text-sm text-muted-foreground">Inga annonser hittades. Prova ett bredare sökord, till exempel bara yrket.</p>
      )}

      {sorted.length > 0 && (
        <ul className="divide-y border-y">
          {sorted.map(job => {
            const s = scores[job.id]
            const level = s ? matchLevel(s.score) : null
            const isOpen = open.has(job.id)
            const meta = [
              job.employer,
              job.municipality,
              job.workingHours,
              job.deadline ? `Sista dag ${formatShortDate(job.deadline)}` : null,
            ].filter(Boolean).join(' · ')
            return (
              <li key={job.id} className="flex flex-col gap-4 py-6 sm:flex-row sm:gap-6">
                <div className="flex-shrink-0 sm:w-28">
                  {s && level ? (
                    <>
                      <p className="text-2xl font-semibold tabular-nums text-primary">{s.score}</p>
                      <p className="text-xs text-muted-foreground">{matchLevelLabel[level]}</p>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">{scoring ? 'Bedöms' : 'Ej bedömd'}</p>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => toggle(job.id)}
                    aria-expanded={isOpen}
                    className="rounded text-left hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <h3 className="text-base font-medium">{job.title}</h3>
                  </button>
                  {meta && <p className="mt-0.5 text-sm text-muted-foreground">{meta}</p>}

                  {s && (
                    <div className="mt-3 space-y-1 text-sm">
                      {s.verdict && <p className="max-w-3xl leading-relaxed">{s.verdict}</p>}
                      {s.matching.length > 0 && (
                        <p>
                          <span className="text-muted-foreground">Har </span>
                          <span className="font-medium text-mint-foreground">{s.matching.join(', ')}</span>
                        </p>
                      )}
                      {s.missing.length > 0 && <p className="text-muted-foreground">Saknar {s.missing.join(', ')}</p>}
                    </div>
                  )}

                  {isOpen && (
                    <div className="mt-4 max-w-3xl whitespace-pre-line border-l-2 border-border pl-4 text-sm leading-relaxed text-muted-foreground">
                      {job.description || 'Annonsen saknar beskrivning.'}
                    </div>
                  )}

                  <p className="mt-3 text-xs text-muted-foreground">
                    Källa: Arbetsförmedlingen ·{' '}
                    <a href={job.url} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-foreground hover:underline">
                      Visa originalannonsen
                    </a>
                    {' · '}
                    <button type="button" onClick={() => toggle(job.id)} className={`${LINK} text-xs`}>
                      {isOpen ? 'Dölj annonstexten' : 'Läs annonsen här'}
                    </button>
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {jobs && hasCv && unscored > 0 && (
        <Button variant="outline" onClick={() => scoreBatch(searched, sorted.filter(j => !scores[j.id]), scores)} disabled={scoring}>
          {scoring ? 'Bedömer' : `Bedöm ${Math.min(BATCH, unscored)} till`}
        </Button>
      )}

      <p className="text-xs text-muted-foreground">
        Annonserna hämtas från Arbetsförmedlingens öppna JobSearch-API (JobTech, CC0). Rekryo sparar dem inte.
      </p>
    </div>
  )
}
