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
import { FormSection, Optional, SkillList, WORK_TYPE_ITEMS, EXPERIENCE_ITEMS, JOB_STATUS_ITEMS } from '@/components/recruiter/form-section'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { JOB_SAVED_PENDING_MESSAGE } from '@/lib/recruiter'
import type { Job } from '@/types/database'

const schema = z.object({
  title: z.string().min(3, 'Ange jobbtitel'),
  description: z.string().min(50, 'Beskrivning måste vara minst 50 tecken'),
  requirements: z.string().optional(),
  location: z.string().optional(),
  work_type: z.string().optional(),
  experience_level: z.string().optional(),
  status: z.string(),
  salary_min: z.string().optional(),
  salary_max: z.string().optional(),
  deadline: z.string().optional(),
})

export function JobEditClient({ job }: { job: Job }) {
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [skills, setSkills] = useState<string[]>(job.skills_required ?? [])
  const [skillInput, setSkillInput] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: job.title,
      description: job.description,
      requirements: job.requirements ?? '',
      location: job.location ?? '',
      work_type: job.work_type ?? '',
      experience_level: job.experience_level ?? '',
      status: job.status,
      salary_min: job.salary_min?.toString() ?? '',
      salary_max: job.salary_max?.toString() ?? '',
      deadline: job.deadline ?? '',
    },
  })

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

  async function onSubmit(data: z.infer<typeof schema>) {
    setLoading(true)
    const res = await fetch('/api/jobs/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        job_id: job.id,
        title: data.title,
        description: data.description,
        requirements: data.requirements || undefined,
        skills_required: skills,
        location: data.location || undefined,
        work_type: data.work_type || undefined,
        experience_level: data.experience_level || undefined,
        status: data.status,
        salary_min: data.salary_min ? parseInt(data.salary_min) : undefined,
        salary_max: data.salary_max ? parseInt(data.salary_max) : undefined,
        deadline: data.deadline || undefined,
      }),
    })
    const result = await res.json()

    if (!res.ok) {
      toast.error('Kunde inte spara', { description: typeof result.error === 'string' ? result.error : undefined })
    } else {
      // Databasen pausar annonser från rekryterare som inte är godkända (0029)
      if (data.status === 'active' && result.job?.status !== 'active') toast.info(JOB_SAVED_PENDING_MESSAGE)
      else toast.success('Ändringarna är sparade')
      router.push('/recruiter/jobs')
    }
    setLoading(false)
  }

  async function deleteJob() {
    if (!confirm('Är du säker på att du vill ta bort annonsen? Alla ansökningar tas också bort.')) return
    setDeleting(true)
    const { error } = await supabase.from('jobs').delete().eq('id', job.id)
    if (error) {
      toast.error('Kunde inte ta bort annonsen')
      setDeleting(false)
    } else {
      toast.success('Annonsen är borttagen')
      router.push('/recruiter/jobs')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {/* 1. Tjänsten */}
      <FormSection number={1} title="Tjänsten" description="Titel, ort och nivå. Det är det kandidaterna ser först.">
        <div className="space-y-2">
          <Label htmlFor="title">Jobbtitel</Label>
          <Input id="title" aria-invalid={!!errors.title} {...register('title')} />
          {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Arbetsform <Optional /></Label>
            <Select items={WORK_TYPE_ITEMS} defaultValue={job.work_type ?? ''} onValueChange={(v) => setValue('work_type', v ?? '')}>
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
            <Select items={EXPERIENCE_ITEMS} defaultValue={job.experience_level ?? ''} onValueChange={(v) => setValue('experience_level', v ?? '')}>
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

      {/* 2. Status och lön */}
      <FormSection number={2} title="Status och lön" description="Bara aktiva annonser syns i jobblistan för jobbsökare.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Status</Label>
            <Select items={JOB_STATUS_ITEMS} defaultValue={job.status} onValueChange={(v) => setValue('status', v ?? job.status)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Aktiv</SelectItem>
                <SelectItem value="paused">Pausad</SelectItem>
                <SelectItem value="closed">Stängd</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="salary_min">Lön från, SEK/mån <Optional /></Label>
            <Input id="salary_min" type="number" inputMode="numeric" {...register('salary_min')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="salary_max">Lön till, SEK/mån <Optional /></Label>
            <Input id="salary_max" type="number" inputMode="numeric" {...register('salary_max')} />
          </div>
        </div>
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
          <SkillList skills={skills} onRemove={s => setSkills(skills.filter(sk => sk !== s))} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="requirements">Formella krav <Optional /></Label>
          <Textarea id="requirements" rows={3} {...register('requirements')} />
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
          Spara ändringar
        </Button>
        <Link href="/recruiter/jobs" className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2">
          Avbryt
        </Link>
      </div>

      {/* Ta bort: åtskilt från spara, med konsekvensen utskriven */}
      <div className="mt-12 flex flex-col gap-3 border-t pt-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">Ta bort annonsen</p>
          <p className="text-sm text-muted-foreground">Alla ansökningar till annonsen tas också bort. Det går inte att ångra.</p>
        </div>
        <Button type="button" variant="outline" onClick={deleteJob} disabled={deleting} className="text-destructive hover:text-destructive">
          {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Ta bort annonsen
        </Button>
      </div>
    </form>
  )
}
