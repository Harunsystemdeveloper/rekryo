'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

const schema = z.object({
  title: z.string().min(3, 'Ange jobbtitel'),
  description: z.string().min(50, 'Beskrivning måste vara minst 50 tecken'),
  requirements: z.string().optional(),
  location: z.string().optional(),
  work_type: z.string().optional(),
  experience_level: z.string().optional(),
  salary_min: z.string().optional(),
  salary_max: z.string().optional(),
  variable_pct: z.string().optional(),
  deadline: z.string().optional(),
})

const SALARY_MODELS = [
  {
    value: 'SEK/mån',
    label: 'Fast månadslön',
    desc: 'Garanterad fast lön varje månad',
    showRange: true,
    minLabel: 'Lägsta lön (SEK/mån)',
    maxLabel: 'Högsta lön (SEK/mån)',
    minPlaceholder: '32 000',
    maxPlaceholder: '55 000',
  },
  {
    value: 'SEK/tim',
    label: 'Timlön',
    desc: 'Betalning per arbetad timme',
    showRange: true,
    minLabel: 'Lägsta timlön (SEK)',
    maxLabel: 'Högsta timlön (SEK)',
    minPlaceholder: '175',
    maxPlaceholder: '280',
  },
  {
    value: 'SEK/år',
    label: 'Årsarvode',
    desc: 'Vanligt för chefer och konsulter',
    showRange: true,
    minLabel: 'Lägsta årsarvode (SEK)',
    maxLabel: 'Högsta årsarvode (SEK)',
    minPlaceholder: '600 000',
    maxPlaceholder: '900 000',
  },
  {
    value: 'fast+rörlig',
    label: 'Fast lön + rörlig del',
    desc: 'Grundlön med bonus/provision ovanpå',
    showRange: true,
    showVariable: true,
    minLabel: 'Fast grundlön (SEK/mån)',
    maxLabel: 'Max total lön inkl. rörlig (SEK/mån)',
    minPlaceholder: '35 000',
    maxPlaceholder: '70 000',
  },
  {
    value: 'provision',
    label: 'Provision / Kommission',
    desc: 'Lön baserad på försäljning eller prestation',
    showRange: true,
    showVariable: true,
    minLabel: 'Garantibelopp/mån (SEK, om det finns)',
    maxLabel: 'Förväntad OTE/mån (SEK)',
    minPlaceholder: '20 000',
    maxPlaceholder: '80 000',
  },
  {
    value: 'ök',
    label: 'Enligt överenskommelse',
    desc: 'Lönen diskuteras individuellt',
    showRange: false,
  },
] as const

const BENEFITS = [
  'Friskvårdsbidrag',
  'Tjänstebil',
  'Sjukvårdsförsäkring',
  'Pension utöver kollektivavtal',
  'Bonusprogram',
  'Aktier / optioner',
  'Flexibla arbetstider',
  'Hemarbete-dagar',
  'Utbildningsbudget',
  'Lunchförmån / friskvård',
  'Föräldralön',
  'Mobiltelefon / surfplatta',
]

export function JobFormClient() {
  const [loading, setLoading] = useState(false)
  const [skills, setSkills] = useState<string[]>([])
  const [skillInput, setSkillInput] = useState('')
  const [salaryModel, setSalaryModel] = useState<string>('SEK/mån')
  const [benefits, setBenefits] = useState<string[]>([])
  const router = useRouter()

  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  })

  const currentModel = SALARY_MODELS.find(m => m.value === salaryModel) ?? SALARY_MODELS[0]

  function addSkill() {
    // Dela på komma/semikolon så "ekonomihantering, juridik" blir två separata
    // kompetenser istället för en enda hopklistrad tagg som aldrig matchar något.
    const parts = skillInput.split(/[,;]/).map(s => s.trim().toLowerCase()).filter(Boolean)
    if (parts.length === 0) return
    setSkills(prev => {
      const next = [...prev]
      for (const p of parts) {
        if (!next.includes(p) && next.length < 20) next.push(p)
      }
      return next
    })
    setSkillInput('')
  }

  function toggleBenefit(b: string) {
    setBenefits(prev => prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b])
  }

  async function onSubmit(data: z.infer<typeof schema>) {
    setLoading(true)

    // Build requirements text: user requirements + benefits
    const benefitsText = benefits.length > 0
      ? `\n\n### Förmåner\n${benefits.map(b => `• ${b}`).join('\n')}`
      : ''
    const fullRequirements = (data.requirements || '') + benefitsText

    // Build variable note for fast+rörlig / provision
    const variableNote = data.variable_pct
      ? ` (rörlig del: upp till ${data.variable_pct}%)`
      : ''

    const res = await fetch('/api/jobs/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: data.title,
        description: data.description,
        requirements: fullRequirements || undefined,
        skills_required: skills,
        location: data.location || undefined,
        work_type: data.work_type || undefined,
        experience_level: data.experience_level || undefined,
        salary_min: data.salary_min ? parseInt(data.salary_min.replace(/\s/g, '')) : undefined,
        salary_max: data.salary_max ? parseInt(data.salary_max.replace(/\s/g, '')) : undefined,
        currency: salaryModel + variableNote,
        deadline: data.deadline || undefined,
      }),
    })
    const result = await res.json()

    if (!res.ok) {
      toast.error('Kunde inte skapa annons', { description: typeof result.error === 'string' ? result.error : undefined })
      setLoading(false)
      return
    }
    toast.success('Annonsen är publicerad')
    router.push(`/recruiter/jobs/${result.job.id}/candidates`)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {/* 1. Tjänsten */}
      <FormSection number={1} title="Tjänsten" description="Titel, ort och nivå. Det är det kandidaterna ser först.">
        <div className="space-y-2">
          <Label htmlFor="title">Jobbtitel</Label>
          <Input id="title" placeholder="t.ex. Sjuksköterska" aria-invalid={!!errors.title} {...register('title')} />
          {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Arbetsform <Optional /></Label>
            <Select onValueChange={(v) => setValue('work_type', (v as string) ?? undefined)}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Välj arbetsform" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="remote">Distans</SelectItem>
                <SelectItem value="hybrid">Hybrid</SelectItem>
                <SelectItem value="on-site">På plats</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Erfarenhetsnivå <Optional /></Label>
            <Select onValueChange={(v) => setValue('experience_level', (v as string) ?? undefined)}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Välj nivå" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ingen">Ingen erfarenhet krävs</SelectItem>
                <SelectItem value="1-2">1–2 års erfarenhet</SelectItem>
                <SelectItem value="3-5">3–5 års erfarenhet</SelectItem>
                <SelectItem value="5-10">5–10 års erfarenhet</SelectItem>
                <SelectItem value="10+">10+ års erfarenhet</SelectItem>
                <SelectItem value="chef">Chefsroll / Ledare</SelectItem>
                <SelectItem value="executive">Ledningsgrupp / C-nivå</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="location">Ort <Optional /></Label>
            <Input id="location" placeholder="t.ex. Göteborg" {...register('location')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="deadline">Sista ansökningsdag <Optional /></Label>
            <Input id="deadline" type="date" {...register('deadline')} />
          </div>
        </div>
      </FormSection>

      {/* 2. Lön och förmåner */}
      <FormSection number={2} title="Lön och förmåner" description="Visas i annonsen. Välj den modell som stämmer för tjänsten.">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Lönemodell</legend>
          <div className="divide-y rounded-lg border">
            {SALARY_MODELS.map(m => (
              <label key={m.value} className="flex cursor-pointer items-baseline gap-3 px-4 py-2.5 hover:bg-muted/50">
                <input
                  type="radio"
                  name="salary-model"
                  value={m.value}
                  checked={salaryModel === m.value}
                  onChange={() => setSalaryModel(m.value)}
                  className="translate-y-0.5 accent-primary"
                />
                <span className="text-sm font-medium">{m.label}</span>
                <span className="text-sm text-muted-foreground">{m.desc}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* Beloppsintervall, visas inte för "Enligt överenskommelse" */}
        {currentModel.showRange && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="salary_min">{currentModel.minLabel}</Label>
              <Input id="salary_min" type="text" inputMode="numeric" placeholder={currentModel.minPlaceholder} {...register('salary_min')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="salary_max">{currentModel.maxLabel}</Label>
              <Input id="salary_max" type="text" inputMode="numeric" placeholder={currentModel.maxPlaceholder} {...register('salary_max')} />
            </div>
          </div>
        )}

        {/* Rörlig del i procent, för fast+rörlig och provision */}
        {'showVariable' in currentModel && currentModel.showVariable && (
          <div className="space-y-2">
            <Label htmlFor="variable_pct">
              {salaryModel === 'provision' ? 'Provisionsandel, % av försäljning' : 'Rörlig del, % av fast lön'} <Optional />
            </Label>
            <div className="flex max-w-[10rem] items-center gap-2">
              <Input id="variable_pct" type="number" min={0} max={200} placeholder="20" {...register('variable_pct')} />
              <span className="text-sm text-muted-foreground">%</span>
            </div>
          </div>
        )}

        {salaryModel === 'ök' && (
          <p className="text-sm text-muted-foreground">
            Kandidaten ser &quot;Enligt överenskommelse&quot;. Du kan beskriva ersättningsnivån i beskrivningen.
          </p>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Förmåner <Optional /></legend>
          <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {BENEFITS.map(b => (
              <label key={b} className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={benefits.includes(b)}
                  onChange={() => toggleBenefit(b)}
                  className="h-4 w-4 accent-primary"
                />
                {b}
              </label>
            ))}
          </div>
        </fieldset>
      </FormSection>

      {/* 3. Kompetenser och krav */}
      <FormSection number={3} title="Kompetenser och krav" description="AI:n rankar kandidaterna mot kompetenserna du anger här.">
        <div className="space-y-2">
          <Label htmlFor="skill-input">Kompetenser som krävs</Label>
          <div className="flex gap-2">
            <Input
              id="skill-input"
              placeholder="t.ex. Patientvård"
              aria-describedby="skill-hint"
              value={skillInput}
              onChange={e => setSkillInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }}
            />
            <Button type="button" variant="outline" onClick={addSkill}>Lägg till</Button>
          </div>
          <p id="skill-hint" className="text-xs leading-relaxed text-muted-foreground">
            Tryck Enter efter varje, eller separera med komma. Utan kompetenser får alla sökande 0 i matchning.
          </p>
          {skills.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 pt-1" aria-label="Valda kompetenser">
              {skills.map(s => (
                <li key={s} className="flex items-center gap-1 rounded-md bg-muted py-0.5 pl-2 pr-1 text-sm">
                  {s}
                  <button
                    type="button"
                    onClick={() => setSkills(skills.filter(sk => sk !== s))}
                    className="rounded px-1 text-muted-foreground hover:text-foreground focus-visible:outline-2"
                    aria-label={`Ta bort ${s}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="requirements">Formella krav <Optional /></Label>
          <Textarea id="requirements" placeholder="t.ex. Legitimation som sjuksköterska" rows={3} {...register('requirements')} />
        </div>
      </FormSection>

      {/* 4. Beskrivning */}
      <FormSection number={4} title="Beskrivning" description="Rollen, ansvarsområden och vad ni erbjuder. Minst 50 tecken.">
        <div className="space-y-2">
          <Label htmlFor="description">Jobbeskrivning</Label>
          <Textarea id="description" rows={8} aria-invalid={!!errors.description} {...register('description')} />
          {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
        </div>
      </FormSection>

      <div className="flex items-center gap-5 border-t pt-8">
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Publicera annons
        </Button>
        <Link href="/recruiter/jobs" className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2">
          Avbryt
        </Link>
      </div>
    </form>
  )
}

function Optional() {
  return <span className="font-normal text-muted-foreground">(valfritt)</span>
}

// Ett avsnitt i formuläret: nummer, rubrik och förklaring i en smal vänsterspalt, fälten
// till höger. Strukturen kommer från linjen ovanför, inte från en låda runt fälten.
function FormSection({
  number,
  title,
  description,
  children,
}: {
  number: number
  title: string
  description: string
  children: React.ReactNode
}) {
  const id = `section-${number}`
  return (
    <section aria-labelledby={id} className="grid gap-6 border-t py-8 lg:grid-cols-[13rem_1fr] lg:gap-12">
      <div>
        <p className="text-xs tabular-nums text-muted-foreground">{number}</p>
        <h2 id={id} className="mt-1 text-base font-medium">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  )
}
