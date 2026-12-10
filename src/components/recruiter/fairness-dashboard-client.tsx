'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2 } from 'lucide-react'
import { ScoreExplainer } from '@/components/match/score-explainer'

interface GroupResult {
  name: string
  n: number
  selection_rate: number | null
  avg_match_score: number | null
  included: boolean
}

interface DimensionResult {
  dimension: 'gender' | 'age_bucket'
  groups: GroupResult[]
  adverse_impact: { reference_group: string | null; lowest_group: string | null; ratio: number | null; flagged: boolean }
  significance: { group_a: string; group_b: string; z_score: number; significant: boolean } | null
  human_review_required: boolean
  hidden_small_groups: number
}

interface AnalysisResult {
  total_applications: number
  total_candidates_with_demographics: number | null
  min_group_size: number
  gender: DimensionResult
  age_bucket: DimensionResult
  human_review_required: boolean
}

const DIMENSION_LABELS = { gender: 'Kön', age_bucket: 'Åldersgrupp' }

// Svenskt decimaltecken, så att 0,92 och gränsen 0,80 skrivs likadant
const sv = (n: number) => n.toFixed(2).replace('.', ',')

function DimensionCard({ result, minGroupSize }: { result: DimensionResult; minGroupSize: number }) {
  const included = result.groups.filter(g => g.included)
  const maxRate = Math.max(0, ...included.map(g => g.selection_rate ?? 0))
  // 4/5-regeln: en grupp vars urvalsfrekvens är under 80 % av den högsta flaggas
  const threshold = maxRate * 0.8
  const ratio = result.adverse_impact.ratio

  return (
    <section className="border-t pt-6" aria-label={DIMENSION_LABELS[result.dimension]}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-medium">{DIMENSION_LABELS[result.dimension]}</h3>
        {result.human_review_required ? (
          <span className="text-sm font-medium text-amber-700 dark:text-amber-400">Bör granskas av en människa</span>
        ) : included.length > 0 ? (
          <span className="text-sm text-muted-foreground">Ingen flagga</span>
        ) : null}
      </div>

      {included.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Ingen grupp har ännu minst {minGroupSize} kandidater med frivilliga uppgifter, så statistiken visas inte. Gränsen finns för att ingen enskild kandidat ska kunna pekas ut.
        </p>
      ) : (
        <>
          <p className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>Andel som gick vidare (shortlistad eller accepterad)</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 border-l-2 border-dashed border-foreground/60" aria-hidden />4/5-gränsen
            </span>
          </p>
          <ul className="space-y-4">
            {included.map(g => {
              const rate = g.selection_rate ?? 0
              const below = maxRate > 0 && rate < threshold
              return (
                <li key={g.name}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span>{g.name}</span>
                    <span className="font-medium tabular-nums">{Math.round(rate * 100)} %</span>
                  </div>
                  <div className="relative h-1.5 rounded-full bg-muted" role="img" aria-label={`${g.name}: ${Math.round(rate * 100)} procent gick vidare${below ? ', under 4/5-gränsen' : ''}`}>
                    <div className={`h-full rounded-full ${below ? 'bg-amber-500' : 'bg-mint'}`} style={{ width: `${rate * 100}%` }} />
                    {maxRate > 0 && (
                      <span className="absolute -top-1.5 -bottom-1.5 border-l-2 border-dashed border-foreground/60" style={{ left: `${threshold * 100}%` }} aria-hidden />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {g.n} kandidater{g.avg_match_score !== null && <> · snittpoäng {g.avg_match_score}</>}
                  </p>
                </li>
              )
            })}
          </ul>

          {ratio !== null && (
            <div className="mt-6 border-t pt-4">
              <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
                <span>Kvot mellan lägsta och högsta grupp</span>
                <span className={`font-medium tabular-nums ${result.adverse_impact.flagged ? 'text-amber-700 dark:text-amber-400' : ''}`}>{sv(ratio)}</span>
              </div>
              <div className="relative h-1.5 rounded-full bg-muted" role="img" aria-label={`Kvot ${sv(ratio)}, gränsen är 0,80`}>
                <span className="absolute -top-1.5 -bottom-1.5 border-l-2 border-dashed border-foreground/60" style={{ left: '80%' }} aria-hidden />
                <span
                  className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background ${result.adverse_impact.flagged ? 'bg-amber-500' : 'bg-mint'}`}
                  style={{ left: `${Math.min(1, ratio) * 100}%` }}
                  aria-hidden
                />
              </div>
              <div className="relative mt-1.5 h-4 text-[11px] tabular-nums text-muted-foreground" aria-hidden>
                <span className="absolute left-0">0</span>
                <span className="absolute -translate-x-1/2" style={{ left: '80%' }}>0,80</span>
                <span className="absolute right-0">1</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {result.adverse_impact.lowest_group} jämfört med {result.adverse_impact.reference_group}.
                {' '}{result.adverse_impact.flagged ? 'Under 0,80 flaggas enligt 4/5-regeln.' : 'Över 0,80, inom 4/5-regeln.'}
                {result.significance && (
                  <> {result.significance.significant
                    ? `Skillnaden är statistiskt signifikant (z = ${sv(result.significance.z_score)}, p < 0,05).`
                    : `Skillnaden är inte statistiskt signifikant (z = ${sv(result.significance.z_score)}).`}</>
                )}
              </p>
            </div>
          )}
        </>
      )}

      {result.hidden_small_groups > 0 && (
        <p className="mt-4 text-xs text-muted-foreground">
          {result.hidden_small_groups === 1 ? 'En grupp visas inte' : `${result.hidden_small_groups} grupper visas inte`}, för få kandidater.
        </p>
      )}
    </section>
  )
}

export interface FairnessOverview {
  total: number
  scored: number
  averageScore: number | null
  buckets: { label: string; count: number }[]
  statusCounts: Record<string, number>
  overrides: number
}

const FUNNEL = [
  { key: 'pending', label: 'Nya' },
  { key: 'reviewed', label: 'Granskade' },
  { key: 'shortlisted', label: 'Shortlistade' },
  { key: 'accepted', label: 'Accepterade' },
  { key: 'rejected', label: 'Avvisade' },
]

function OverviewSection({ overview }: { overview: FairnessOverview }) {
  const maxBucket = Math.max(1, ...overview.buckets.map(b => b.count))
  const maxStatus = Math.max(1, ...FUNNEL.map(f => overview.statusCounts[f.key] ?? 0))
  const stats = [
    { label: 'Ansökningar', value: overview.total },
    { label: 'AI-matchade', value: overview.scored },
    { label: 'Snittpoäng', value: overview.averageScore ?? '–' },
    { label: 'Mänskliga justeringar', value: overview.overrides },
  ]

  return (
    <section aria-labelledby="overview" className="space-y-8">
      <div>
        <h2 id="overview" className="text-lg font-medium">Översikt</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Alla dina annonser. Bygger bara på ansökningar och poäng, inga personuppgifter om grupper.</p>
      </div>

      <div className="grid grid-cols-2 border-y lg:grid-cols-4 max-lg:[&>*:nth-child(odd)]:border-r max-lg:[&>*:nth-child(n+3)]:border-t lg:[&>*:not(:last-child)]:border-r">
        {stats.map(stat => (
          <div key={stat.label} className="px-4 py-5 first:pl-0 lg:px-6 lg:first:pl-0">
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-1 text-2xl font-medium tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-12 lg:grid-cols-2">
        <div className="border-t pt-6">
          <h3 className="text-base font-medium">Poängfördelning</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">Hur AI-poängen sprider sig över alla matchade kandidater</p>
          <ScoreExplainer variant="recruiter" className="mt-1.5 mb-5" />
          {overview.scored === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">Inga kandidater är AI-matchade än.</p>
          ) : (
            <div className="flex h-44 items-end gap-3" role="img" aria-label={`Poängfördelning: ${overview.buckets.map(b => `${b.label}: ${b.count}`).join(', ')}`}>
              {overview.buckets.map(b => (
                <div key={b.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-xs tabular-nums">{b.count}</span>
                  <div className="w-full max-w-9 rounded-t bg-primary" style={{ height: `${Math.max(b.count ? 6 : 2, (b.count / maxBucket) * 100)}%` }} />
                  <span className="text-[11px] tabular-nums text-muted-foreground">{b.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t pt-6">
          <h3 className="text-base font-medium">Urvalstratt</h3>
          <p className="mb-5 mt-0.5 text-sm text-muted-foreground">Var i processen ansökningarna befinner sig just nu</p>
          {overview.total === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">Inga ansökningar än.</p>
          ) : (
            <ul className="space-y-3">
              {FUNNEL.map(f => {
                const count = overview.statusCounts[f.key] ?? 0
                return (
                  <li key={f.key}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span>{f.label}</span>
                      <span className="tabular-nums">{count}</span>
                    </div>
                    <div className="mt-1.5 h-1 rounded-full bg-muted" aria-hidden>
                      <div className="h-1 rounded-full bg-primary" style={{ width: `${(count / maxStatus) * 100}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

const PRINCIPLES = [
  { title: 'Namnet döljs för AI:n', text: 'Kandidatens namn skickas inte med när AI:n poängsätter, eftersom namn kan avslöja kön eller ursprung.' },
  { title: 'Små grupper visas inte', text: 'En grupp måste ha minst fem kandidater innan statistiken visas, så att ingen enskild person kan pekas ut.' },
  { title: 'Frivilliga uppgifter', text: 'Kön och födelseår lämnas bara om kandidaten själv vill, sparas separat och visas aldrig för dig per person.' },
  { title: 'Människan har sista ordet', text: 'Du kan justera varje AI-poäng. Justeringen kräver en motivering och sparas i AI-loggen, liksom varje analys här.' },
]

function PrinciplesSection() {
  return (
    <section aria-labelledby="principles" className="border-t pt-6">
      <h2 id="principles" className="text-lg font-medium">Så skyddas kandidaterna</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">Inbyggt i hur matchningen och analysen fungerar</p>
      <dl className="mt-5 grid gap-x-12 gap-y-6 sm:grid-cols-2">
        {PRINCIPLES.map(p => (
          <div key={p.title}>
            <dt className="text-sm font-medium">{p.title}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function FairnessDashboardClient({ jobs, overview }: { jobs: { id: string; title: string }[]; overview: FairnessOverview }) {
  const [jobId, setJobId] = useState<string>('all')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const jobItems = { all: 'Alla mina jobbannonser', ...Object.fromEntries(jobs.map(j => [j.id, j.title])) }

  async function analyze() {
    setLoading(true)
    const res = await fetch('/api/fairness/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jobId === 'all' ? {} : { job_id: jobId }),
    })
    const data = await res.json().catch(() => ({}))
    // Fel visas i sidan i stället för som toast: "Inga ansökningar att analysera" är
    // ett normalt läge för en ny rekryterare, inte ett tekniskt fel.
    if (!res.ok) {
      setResult(null)
      setError(typeof data.error === 'string' ? data.error : 'Analysen kunde inte köras. Försök igen om en stund.')
    } else {
      setResult(data)
      setError(null)
    }
    setLoading(false)
  }

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Rättvisa i urvalet</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Följ hur AI-poängen fördelar sig och om kandidater i olika grupper går vidare i olika takt. Det hjälper dig upptäcka mönster som en människa bör granska.
        </p>
      </div>

      <OverviewSection overview={overview} />

      <PrinciplesSection />

      <section aria-labelledby="groups" className="space-y-5 border-t pt-6">
        <div>
          <h2 id="groups" className="text-lg font-medium">Gruppanalys</h2>
          <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">
            Anonymiserad statistik per kön och åldersgrupp, baserad på uppgifter kandidaterna frivilligt lämnat. Enskilda personer visas aldrig.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Select items={jobItems} value={jobId} onValueChange={v => setJobId(v ?? 'all')}>
            <SelectTrigger className="sm:w-64" aria-label="Välj annons"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alla mina jobbannonser</SelectItem>
              {jobs.map(j => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={analyze} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
            {result ? 'Kör om analysen' : 'Analysera'}
          </Button>
        </div>

        {!result && (
          <div className="py-4 text-sm">
            {error ? (
              <>
                <p className="font-medium">{error}</p>
                <p className="mt-1 max-w-md text-muted-foreground">Analysen behöver ansökningar att jämföra. Kom tillbaka när kandidaterna har börjat söka.</p>
              </>
            ) : (
              <>
                <p className="font-medium">Kör analysen när du vill kontrollera urvalet</p>
                <p className="mt-1 max-w-md text-muted-foreground">
                  Analysen jämför hur stor andel i varje grupp som shortlistats eller accepterats. Varje körning sparas i AI-loggen.
                </p>
              </>
            )}
          </div>
        )}

        {result && (
          <>
            {result.human_review_required && (
              <div className="border-l-2 border-amber-500 pl-4" role="alert">
                <div className="text-sm">
                  <p className="font-medium">En människa bör granska urvalet</p>
                  <p className="mt-0.5 text-muted-foreground">
                    Analysen hittade en möjlig systematisk skillnad mellan grupper. Det betyder inte att urvalet är orättvist, men matchningarna och besluten bör granskas manuellt innan du går vidare.
                  </p>
                </div>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              {result.total_applications} ansökningar, varav {result.total_candidates_with_demographics ?? `färre än ${result.min_group_size}`} kandidater har lämnat frivilliga uppgifter. Grupper med färre än {result.min_group_size} kandidater visas inte.
            </p>

            <div className="grid gap-12 lg:grid-cols-2">
              <DimensionCard result={result.gender} minGroupSize={result.min_group_size} />
              <DimensionCard result={result.age_bucket} minGroupSize={result.min_group_size} />
            </div>
          </>
        )}
      </section>
    </div>
  )
}
