'use client'

import { useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid
} from 'recharts'

interface Job {
  id: string
  title: string
  status: string
  created_at: string
  views: number
}

interface Application {
  id: string
  job_id: string
  status: string
  match_score: number | null
  first_matched_at: string | null
  decided_at: string | null
  created_at: string
  updated_at: string
}

interface TimeEvent {
  application_id: string
  created_at: string
}

interface InviteRow {
  id: string
  opened_at: string | null
  responded_at: string | null
  created_at: string
}

/** Antagande använt i ROI-uppskattningen — allt annat i denna vy är faktiska mätvärden. */
const ASSUMED_MANUAL_MINUTES_PER_CANDIDATE = 15

function hoursBetween(a: string, b: string): number {
  return (new Date(b).getTime() - new Date(a).getTime()) / (1000 * 60 * 60)
}

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null
  return nums.reduce((s, n) => s + n, 0) / nums.length
}

function formatDuration(hours: number | null): string {
  if (hours == null) return '—'
  const one = (n: number) => n.toLocaleString('sv-SE', { maximumFractionDigits: 1 })
  if (hours < 1) return `${Math.round(hours * 60)} min`
  if (hours < 48) return `${one(hours)} tim`
  return `${one(hours / 24)} dagar`
}

const STATUS_ORDER = ['pending', 'reviewed', 'shortlisted', 'accepted', 'rejected'] as const

const STATUS_LABELS: Record<string, string> = {
  pending: 'Ny',
  reviewed: 'Granskad',
  shortlisted: 'Shortlistad',
  accepted: 'Accepterad',
  rejected: 'Avvisad',
}

export function RecruiterAnalyticsClient({
  jobs,
  applications,
  shortlistCount,
  shortlistEvents = [],
  interviewEvents = [],
  invites = [],
  generatedAt,
}: {
  jobs: Job[]
  applications: Application[]
  shortlistCount: number
  shortlistEvents?: TimeEvent[]
  interviewEvents?: TimeEvent[]
  invites?: InviteRow[]
  /** Tidpunkten sidan hämtades på servern, så att veckoindelningen blir densamma i server och webbläsare */
  generatedAt: string
}) {
  // Ansökningar per vecka, de senaste 8 veckorna. Varje stapel är sju dagar bakåt från idag
  // och märks med veckans första dag ("3 nov"), så att två veckor aldrig delar etikett.
  const weeklyData = useMemo(() => {
    const WEEK = 7 * 24 * 60 * 60 * 1000
    const now = new Date(generatedAt).getTime()
    const buckets = Array.from({ length: 8 }, (_, i) => {
      const start = new Date(now - (8 - i) * WEEK)
      return {
        week: start.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }).replace('.', ''),
        count: 0,
      }
    })
    applications.forEach(a => {
      const weeksAgo = Math.floor((now - new Date(a.created_at).getTime()) / WEEK)
      if (weeksAgo >= 0 && weeksAgo < 8) buckets[7 - weeksAgo].count++
    })
    return buckets
  }, [applications, generatedAt])

  // Matchpoängsfördelning (buckets)
  const scoreDistribution = useMemo(() => {
    const buckets = [
      { label: '0–20', min: 0, max: 20, count: 0 },
      { label: '21–40', min: 21, max: 40, count: 0 },
      { label: '41–60', min: 41, max: 60, count: 0 },
      { label: '61–80', min: 61, max: 80, count: 0 },
      { label: '81–100', min: 81, max: 100, count: 0 },
    ]
    applications.forEach(a => {
      if (a.match_score == null) return
      const bucket = buckets.find(b => a.match_score! >= b.min && a.match_score! <= b.max)
      if (bucket) bucket.count++
    })
    return buckets
  }, [applications])

  // Jobb per visningar
  const topJobsByViews = useMemo(() => {
    return [...jobs].sort((a, b) => b.views - a.views).slice(0, 5)
  }, [jobs])

  // Topp jobb per ansökningar
  const topJobsByApps = useMemo(() => {
    const counts: Record<string, number> = {}
    applications.forEach(a => { counts[a.job_id] = (counts[a.job_id] ?? 0) + 1 })
    return jobs
      .map(j => ({ ...j, appCount: counts[j.id] ?? 0 }))
      .sort((a, b) => b.appCount - a.appCount)
      .slice(0, 5)
  }, [jobs, applications])

  // ── Steg 4: Mätbara resultat & ROI ──
  const appById = useMemo(() => new Map(applications.map(a => [a.id, a])), [applications])

  const timeToFirstMatchHours = useMemo(() => avg(
    applications.filter(a => a.first_matched_at).map(a => hoursBetween(a.created_at, a.first_matched_at!))
  ), [applications])

  const timeToShortlistHours = useMemo(() => avg(
    shortlistEvents
      .map(e => {
        const app = appById.get(e.application_id)
        return app ? hoursBetween(app.created_at, e.created_at) : null
      })
      .filter((h): h is number => h !== null)
  ), [shortlistEvents, appById])

  const timeToInterviewHours = useMemo(() => avg(
    interviewEvents
      .map(e => {
        const app = appById.get(e.application_id)
        return app ? hoursBetween(app.created_at, e.created_at) : null
      })
      .filter((h): h is number => h !== null)
  ), [interviewEvents, appById])

  const interviewedApplicationIds = useMemo(() => new Set(interviewEvents.map(e => e.application_id)), [interviewEvents])
  const interviewRate = applications.length > 0 ? Math.round((interviewedApplicationIds.size / applications.length) * 100) : 0
  const offerCount = applications.filter(a => a.status === 'accepted').length
  const offerRate = applications.length > 0 ? Math.round((offerCount / applications.length) * 100) : 0

  const avgScoreHired = avg(applications.filter(a => a.status === 'accepted' && a.match_score != null).map(a => a.match_score!))
  const avgScoreNotHired = avg(applications.filter(a => a.status === 'rejected' && a.match_score != null).map(a => a.match_score!))

  const matchedApplicationCount = applications.filter(a => a.match_score != null).length
  const estimatedHoursSaved = Math.round((matchedApplicationCount * ASSUMED_MANUAL_MINUTES_PER_CANDIDATE) / 60 * 10) / 10

  // ── Steg 8: Kandidataktivering ──
  const inviteCount = invites.length
  const openedCount = invites.filter(i => i.opened_at).length
  const respondedCount = invites.filter(i => i.responded_at).length
  const openRate = inviteCount > 0 ? Math.round((openedCount / inviteCount) * 100) : null
  const responseRate = inviteCount > 0 ? Math.round((respondedCount / inviteCount) * 100) : null

  // KPI-nyckeltal
  const totalApps = applications.length
  const avgScore = applications.filter(a => a.match_score != null).length > 0
    ? Math.round(applications.filter(a => a.match_score != null).reduce((s, a) => s + (a.match_score ?? 0), 0) / applications.filter(a => a.match_score != null).length)
    : null
  const activeJobs = jobs.filter(j => j.status === 'active').length
  const totalViews = jobs.reduce((s, j) => s + j.views, 0)

  const scoredCount = applications.filter(a => a.match_score != null).length
  const statusRows = STATUS_ORDER.map(key => {
    const count = applications.filter(a => a.status === key).length
    return { key, label: STATUS_LABELS[key], value: count, note: totalApps > 0 ? `${Math.round((count / totalApps) * 100)} %` : undefined }
  })

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">Statistik för dina annonser och ansökningar</p>
      </div>

      {/* Nyckeltal: två rader utan kort, med hårfina avdelare */}
      <StatRow title="Översikt">
        <Stat label="Aktiva annonser" value={activeJobs} note={`${jobs.length} totalt`} />
        <Stat label="Ansökningar" value={totalApps} note={`${shortlistCount} shortlistade`} />
        <Stat label="Snitt matchpoäng" value={avgScore != null ? avgScore : '–'} note={scoredCount > 0 ? `${scoredCount} bedömda` : 'Ingen bedömd än'} />
        <Stat label="Annonsvisningar" value={totalViews} />
      </StatRow>

      <StatRow title="Resultat">
        <Stat label="Tid till första matchning" value={formatDuration(timeToFirstMatchHours)} note="Från ansökan till AI-poäng" />
        <Stat label="Tid till shortlist" value={formatDuration(timeToShortlistHours)} note="Från ansökan till shortlist" />
        <Stat label="Går vidare till intervju" value={`${interviewRate} %`} note={`${formatDuration(timeToInterviewHours)} i snitt till bokning`} />
        <Stat label="Får erbjudande" value={`${offerRate} %`} note={`${offerCount} av ${totalApps} ansökningar`} />
      </StatRow>

      {/* Huvuddiagram i full bredd */}
      <Section title="Ansökningar per vecka" description="De senaste 8 veckorna">
        {totalApps === 0 ? (
          <Empty>Inga ansökningar än</Empty>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={weeklyData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="week" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip formatter={(v) => [v, 'Ansökningar']} contentStyle={TOOLTIP_STYLE} cursor={{ stroke: 'var(--border)' }} />
              <Line type="monotone" dataKey="count" stroke="var(--primary)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Section>

      <div className="grid gap-12 lg:grid-cols-2">
        <Section title="Status" description="Var ansökningarna står just nu">
          {totalApps === 0 ? <Empty>Inga ansökningar än</Empty> : <BarList rows={statusRows} max={Math.max(...statusRows.map(r => r.value), 1)} />}
        </Section>

        <Section title="Matchpoäng" description="Hur de bedömda kandidaterna fördelar sig">
          {scoredCount === 0 ? (
            <Empty>Kör AI-matchning på dina kandidater för att se fördelningen</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={scoreDistribution} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip formatter={(v) => [v, 'Kandidater']} contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'var(--muted)' }} />
                <Bar dataKey="count" fill="var(--primary)" radius={[3, 3, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Section>
      </div>

      <div className="grid gap-12 lg:grid-cols-2">
        <Section title="Flest ansökningar" description="Dina fem annonser med flest sökande">
          {topJobsByApps.length === 0 ? (
            <Empty>Inga annonser än</Empty>
          ) : (
            <BarList
              rows={topJobsByApps.map(j => ({ key: j.id, label: j.title, value: j.appCount, note: j.status === 'active' ? undefined : 'Stängd' }))}
              max={Math.max(topJobsByApps[0]?.appCount ?? 0, 1)}
            />
          )}
        </Section>

        <Section title="Flest visningar" description="Dina fem mest visade annonser">
          {topJobsByViews.filter(j => j.views > 0).length === 0 ? (
            <Empty>Inga visningar registrerade än</Empty>
          ) : (
            <BarList
              rows={topJobsByViews.filter(j => j.views > 0).map(j => ({ key: j.id, label: j.title, value: j.views }))}
              max={Math.max(topJobsByViews[0]?.views ?? 0, 1)}
            />
          )}
        </Section>
      </div>

      {(avgScoreHired != null || avgScoreNotHired != null) && (
        <Section
          title="Matchpoäng för anställda och avvisade"
          description="Om AI-matchningen förutsäger utfallet bör anställda i snitt ha haft högre poäng."
        >
          <BarList
            rows={[
              { key: 'hired', label: 'Anställda', value: avgScoreHired != null ? Math.round(avgScoreHired) : 0 },
              { key: 'rejected', label: 'Avvisade', value: avgScoreNotHired != null ? Math.round(avgScoreNotHired) : 0 },
            ]}
            max={100}
          />
        </Section>
      )}

      {inviteCount > 0 && (
        <StatRow title="Utskick till talangpoolen" cols={3}>
          <Stat label="Skickade inbjudningar" value={inviteCount} />
          <Stat label="Öppnade" value={`${openRate} %`} note={`${openedCount} av ${inviteCount}`} />
          <Stat label="Besvarade" value={`${responseRate} %`} note={`${respondedCount} av ${inviteCount}`} />
        </StatRow>
      )}

      {/* Uppskattning, inte mätvärde: hålls lika lugn som övriga siffror och förklaras i en fotnot */}
      <Section title="Uppskattad tidsbesparing">
        <p className="text-2xl font-medium tabular-nums">cirka {estimatedHoursSaved.toLocaleString('sv-SE')} timmar</p>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Bygger på ett antagande om att manuell CV-granskning tar cirka {ASSUMED_MANUAL_MINUTES_PER_CANDIDATE} minuter per kandidat.
          AI:n har bedömt {matchedApplicationCount} kandidater. Övriga siffror på sidan är faktiska mätvärden.
        </p>
      </Section>
    </div>
  )
}

const AXIS_TICK = { fontSize: 11, fill: 'var(--muted-foreground)' }
const TOOLTIP_STYLE = {
  background: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  color: 'var(--popover-foreground)',
  fontSize: 12,
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="border-t pt-6">
      <h2 className="text-base font-medium">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function StatRow({ title, cols = 4, children }: { title: string; cols?: 3 | 4; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-sm text-muted-foreground">{title}</h2>
      <div className={`grid grid-cols-2 border-y ${cols === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} [&>*]:border-border max-lg:[&>*:nth-child(odd)]:border-r lg:[&>*:not(:last-child)]:border-r max-lg:[&>*:nth-child(n+3)]:border-t`}>
        {children}
      </div>
    </section>
  )
}

function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="px-4 py-5 first:pl-0 lg:px-6 lg:first:pl-0">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-medium tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
    </div>
  )
}

// Rangordnad lista med tunna staplar i en färg. Används där ett cirkel- eller stapeldiagram
// annars hade konkurrerat med huvuddiagrammet.
function BarList({ rows, max }: { rows: { key: string; label: string; value: number; note?: string }[]; max: number }) {
  return (
    <ul className="space-y-3">
      {rows.map(r => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="flex-shrink-0 tabular-nums">
              {r.note && <span className="mr-2 text-xs text-muted-foreground">{r.note}</span>}
              {r.value}
            </span>
          </div>
          <div className="mt-1.5 h-1 rounded-full bg-muted" aria-hidden>
            <div className="h-1 rounded-full bg-primary" style={{ width: `${Math.round((r.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-sm text-muted-foreground">{children}</p>
}
