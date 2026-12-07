'use client'

import { useState, useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Loader2 } from 'lucide-react'
import { FormSection, Optional } from '@/components/recruiter/form-section'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { checkImageUpload, IMAGE_ACCEPT } from '@/lib/uploads'
import type { Profile, CompanyProfile, Testimonial } from '@/types/database'

const schema = z.object({
  company_name: z.string().min(1, 'Ange företagsnamn'),
  industry: z.string().optional(),
  description: z.string().max(1000).optional(),
  website: z.string().url().optional().or(z.literal('')),
  location: z.string().optional(),
  size: z.string().optional(),
})

const INDUSTRIES = ['IT & Tech', 'Finans', 'Hälsovård', 'Utbildning', 'Handel', 'Tillverkning', 'Konsult', 'Media', 'Offentlig sektor', 'Annat']
// Base UI:s Select visar värdet om den inte får veta etiketterna
const SIZE_ITEMS: Record<string, string> = {
  '1-10': '1–10 anställda', '11-50': '11–50 anställda', '51-200': '51–200 anställda', '201-500': '201–500 anställda', '500+': 'Fler än 500 anställda',
}

const BRAND_COLORS = ['#6d28d9', '#2563eb', '#0891b2', '#059669', '#d97706', '#dc2626', '#db2777', '#4f46e5']

export function CompanyProfileClient({ profile, company }: { profile: Profile; company: CompanyProfile | null }) {
  const [saving, setSaving] = useState(false)
  const [logoUploading, setLogoUploading] = useState(false)
  const [logoUrl, setLogoUrl] = useState(company?.logo_url ?? '')
  const [coverUploading, setCoverUploading] = useState(false)
  const [coverUrl, setCoverUrl] = useState(company?.cover_image_url ?? '')
  const [brandColor, setBrandColor] = useState(company?.brand_color ?? BRAND_COLORS[0])
  const [testimonials, setTestimonials] = useState<Testimonial[]>(company?.testimonials ?? [])
  const logoRef = useRef<HTMLInputElement>(null)
  const coverRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      company_name: company?.company_name ?? '',
      industry: company?.industry ?? '',
      description: company?.description ?? '',
      website: company?.website ?? '',
      location: company?.location ?? '',
      size: company?.size ?? '',
    },
  })

  async function uploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const check = checkImageUpload(file)
    if (!check.ok) { toast.error(check.error); return }
    setLogoUploading(true)
    const path = `logos/${profile.id}.${check.ext}`
    const { error } = await supabase.storage.from('logos').upload(path, file, { upsert: true })
    if (error) { toast.error('Uppladdning misslyckades'); setLogoUploading(false); return }
    const { data: { publicUrl } } = supabase.storage.from('logos').getPublicUrl(path)
    setLogoUrl(publicUrl)
    toast.success('Logotypen är uppladdad')
    setLogoUploading(false)
  }

  async function uploadCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const check = checkImageUpload(file)
    if (!check.ok) { toast.error(check.error); return }
    setCoverUploading(true)
    const path = `covers/${profile.id}.${check.ext}`
    const { error } = await supabase.storage.from('logos').upload(path, file, { upsert: true })
    if (error) { toast.error('Uppladdning misslyckades'); setCoverUploading(false); return }
    const { data: { publicUrl } } = supabase.storage.from('logos').getPublicUrl(path)
    setCoverUrl(publicUrl)
    toast.success('Omslagsbilden är uppladdad')
    setCoverUploading(false)
  }

  function addTestimonial() {
    setTestimonials(prev => [...prev, { name: '', role: '', quote: '' }])
  }

  function updateTestimonial(i: number, patch: Partial<Testimonial>) {
    setTestimonials(prev => prev.map((t, idx) => idx === i ? { ...t, ...patch } : t))
  }

  function removeTestimonial(i: number) {
    setTestimonials(prev => prev.filter((_, idx) => idx !== i))
  }

  async function onSubmit(data: z.infer<typeof schema>) {
    setSaving(true)
    const { error } = await supabase.from('company_profiles').upsert({
      recruiter_id: profile.id,
      ...data,
      logo_url: logoUrl || null,
      cover_image_url: coverUrl || null,
      brand_color: brandColor || null,
      testimonials: testimonials.filter(t => t.name.trim() && t.quote.trim()),
      updated_at: new Date().toISOString(),
    }, { onConflict: 'recruiter_id' })
    if (error) toast.error('Kunde inte spara', { description: error.message })
    else toast.success('Företagsprofilen är sparad')
    setSaving(false)
  }

  const [name, industry, location] = useWatch({ control, name: ['company_name', 'industry', 'location'] })
  const initials = (name || '').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 flex items-end justify-between gap-4">
        <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Företagsprofil</h1>
        {company?.id && (
          <Link href={`/company/${company.id}`} className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2">
            Visa karriärsidan
          </Link>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {/* 1. Företaget */}
        <FormSection number={1} title="Företaget" description="Namn och bransch visas i era annonser och på er karriärsida.">
          <div className="space-y-2">
            <Label htmlFor="company_name">Företagsnamn</Label>
            <Input id="company_name" placeholder="t.ex. Nordlund Data AB" aria-invalid={!!errors.company_name} {...register('company_name')} />
            {errors.company_name && <p className="text-xs text-destructive">{errors.company_name.message}</p>}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Bransch <Optional /></Label>
              <Select defaultValue={company?.industry ?? ''} onValueChange={(v) => setValue('industry', (v as string) ?? undefined)}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Välj bransch" /></SelectTrigger>
                <SelectContent>
                  {INDUSTRIES.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Antal anställda <Optional /></Label>
              <Select items={SIZE_ITEMS} defaultValue={company?.size ?? ''} onValueChange={(v) => setValue('size', (v as string) ?? undefined)}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Välj storlek" /></SelectTrigger>
                <SelectContent>
                  {Object.entries(SIZE_ITEMS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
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
              <Label htmlFor="website">Webbplats <Optional /></Label>
              <Input id="website" type="url" placeholder="https://" aria-invalid={!!errors.website} {...register('website')} />
              {errors.website && <p className="text-xs text-destructive">Ange en hel adress, med https://</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Om företaget <Optional /></Label>
            <Textarea id="description" placeholder="Vad ni gör och hur det är att jobba hos er" rows={5} {...register('description')} />
          </div>
        </FormSection>

        {/* 2. Logotyp och omslag */}
        <FormSection number={2} title="Logotyp och omslag" description="Logotypen visas i jobblistan och på karriärsidan. Omslaget visas överst på karriärsidan.">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 rounded-lg ring-1 ring-border">
              <AvatarImage src={logoUrl} className="object-contain" />
              <AvatarFallback className="rounded-lg bg-muted text-sm text-muted-foreground">{initials || 'Logo'}</AvatarFallback>
            </Avatar>
            <div>
              <input ref={logoRef} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={uploadLogo} />
              <Button type="button" variant="outline" size="sm" onClick={() => logoRef.current?.click()} disabled={logoUploading}>
                {logoUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {logoUrl ? 'Byt logotyp' : 'Ladda upp logotyp'}
              </Button>
              <p className="mt-1.5 text-xs text-muted-foreground">PNG eller SVG, högst 2 MB</p>
            </div>
          </div>

          <div className="space-y-3">
            {coverUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverUrl} alt="Nuvarande omslagsbild" className="h-32 w-full rounded-lg border object-cover" />
            )}
            <input ref={coverRef} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={uploadCover} />
            <Button type="button" variant="outline" size="sm" onClick={() => coverRef.current?.click()} disabled={coverUploading}>
              {coverUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {coverUrl ? 'Byt omslagsbild' : 'Ladda upp omslagsbild'}
            </Button>
            <p className="text-xs text-muted-foreground">Rekommenderad storlek 1600 × 400 px.</p>
          </div>
        </FormSection>

        {/* 3. Varumärkesfärg, med förhandsvisning av det som fylls i */}
        <FormSection number={3} title="Varumärkesfärg" description="Accentfärg på karriärsidan: logotypens ram, branschen och knappen till era tjänster.">
          <fieldset>
            <legend className="sr-only">Välj färg</legend>
            <div className="flex flex-wrap items-center gap-2">
              {BRAND_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setBrandColor(c)}
                  aria-pressed={brandColor === c}
                  aria-label={`Färg ${c}`}
                  className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-background focus-visible:outline-2 focus-visible:outline-offset-4 ${brandColor === c ? 'ring-2 ring-foreground' : ''}`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <label className="ml-2 flex cursor-pointer items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <input type="color" value={brandColor} onChange={e => setBrandColor(e.target.value)} className="h-8 w-8 cursor-pointer rounded border bg-transparent" />
                Egen färg
              </label>
            </div>
          </fieldset>

          <div>
            <p className="mb-2 text-xs text-muted-foreground">Förhandsvisning</p>
            <div className="rounded-lg border p-5">
              <div className="flex items-center gap-4">
                <Avatar className="h-14 w-14 rounded-xl border-2" style={{ borderColor: brandColor }}>
                  <AvatarImage src={logoUrl} className="object-contain" />
                  <AvatarFallback className="rounded-xl text-white" style={{ background: brandColor }}>{initials || '?'}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-lg font-medium">{name || 'Företagsnamn'}</p>
                    {industry && (
                      <span className="rounded-md px-2 py-0.5 text-xs font-medium" style={{ background: `${brandColor}1a`, color: brandColor }}>{industry}</span>
                    )}
                  </div>
                  {location && <p className="text-sm text-muted-foreground">{location}</p>}
                </div>
              </div>
              <span className="mt-4 inline-flex h-9 items-center rounded-lg px-4 text-sm font-medium text-white" style={{ background: brandColor }} aria-hidden>
                Se alla tjänster
              </span>
            </div>
          </div>
        </FormSection>

        {/* 4. Medarbetarcitat */}
        <FormSection number={4} title="Medarbetarcitat" description="Visas på karriärsidan. Ett citat utan namn eller text sparas inte.">
          {testimonials.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {testimonials.map((t, i) => (
                <li key={i} className="space-y-3 p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input aria-label={`Namn, citat ${i + 1}`} placeholder="Namn" value={t.name} onChange={e => updateTestimonial(i, { name: e.target.value })} />
                    <Input aria-label={`Roll, citat ${i + 1}`} placeholder="Roll, t.ex. Utvecklare" value={t.role} onChange={e => updateTestimonial(i, { role: e.target.value })} />
                  </div>
                  <Textarea aria-label={`Citat ${i + 1}`} placeholder="Hur det är att jobba hos er, med egna ord" rows={2} value={t.quote} onChange={e => updateTestimonial(i, { quote: e.target.value })} />
                  <button type="button" onClick={() => removeTestimonial(i)} className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-destructive hover:underline focus-visible:outline-2">
                    Ta bort citatet
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Button type="button" variant="outline" size="sm" onClick={addTestimonial}>Lägg till citat</Button>
        </FormSection>

        <div className="flex items-center gap-5 border-t pt-8">
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Spara företagsprofil
          </Button>
          <p className="text-xs text-muted-foreground">Logotyp, färg och citat sparas också med den här knappen.</p>
        </div>
      </form>
    </div>
  )
}
