'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { FormSection, Optional } from '@/components/recruiter/form-section'
import { WORK_TYPE_LABEL } from '@/lib/utils'
import type { PreferenceFields } from '@/lib/preferences'
import type { WorkType } from '@/types/database'

const WORK_TYPES: WorkType[] = ['on-site', 'hybrid', 'remote']

function toList(text: string, max: number): string[] {
  return [...new Set(text.split(',').map(s => s.trim().slice(0, 60)).filter(Boolean))].slice(0, max)
}

export function PreferencesForm({ userId, initial }: { userId: string; initial: PreferenceFields }) {
  const [roles, setRoles] = useState(initial.roles.join(', '))
  const [locations, setLocations] = useState(initial.locations.join(', '))
  const [minSalary, setMinSalary] = useState(initial.min_salary ? String(initial.min_salary) : '')
  const [workTypes, setWorkTypes] = useState<WorkType[]>(initial.work_types)
  const [saving, setSaving] = useState(false)

  function toggle(w: WorkType) {
    setWorkTypes(prev => (prev.includes(w) ? prev.filter(x => x !== w) : [...prev, w]))
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const salary = parseInt(minSalary.replace(/\s/g, ''), 10)
    const { error } = await createClient().from('seeker_preferences').upsert({
      seeker_id: userId,
      roles: toList(roles, 10),
      locations: toList(locations, 10),
      min_salary: Number.isFinite(salary) && salary > 0 ? Math.min(salary, 1_000_000) : null,
      work_types: workTypes,
      updated_at: new Date().toISOString(),
    })
    setSaving(false)
    if (error) toast.error('Preferenserna kunde inte sparas', { description: error.message })
    else toast.success('Preferenserna är sparade')
  }

  return (
    <form onSubmit={save} noValidate>
      <FormSection number={1} title="Roll och ort" description="Vilka jobb du letar efter och var. Separera flera med komma.">
        <div className="space-y-2">
          <Label htmlFor="pref-roles">Roller <Optional /></Label>
          <Input id="pref-roles" placeholder="t.ex. frontendutvecklare, UX-designer" value={roles} onChange={e => setRoles(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pref-locations">Orter <Optional /></Label>
          <Input id="pref-locations" placeholder="t.ex. Göteborg, Borås" value={locations} onChange={e => setLocations(e.target.value)} />
        </div>
      </FormSection>

      <FormSection number={2} title="Villkor" description="Annonser som anger en lägre lön eller en annan arbetsform visas inte.">
        <div className="space-y-2">
          <Label htmlFor="pref-salary">Lägsta lön, kr/mån <Optional /></Label>
          <Input id="pref-salary" inputMode="numeric" placeholder="t.ex. 40000" value={minSalary} onChange={e => setMinSalary(e.target.value)} className="max-w-[12rem]" />
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Arbetsform <Optional /></legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {WORK_TYPES.map(w => (
              <label key={w} className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input type="checkbox" checked={workTypes.includes(w)} onChange={() => toggle(w)} className="h-4 w-4 accent-primary" />
                {WORK_TYPE_LABEL[w]}
              </label>
            ))}
          </div>
        </fieldset>
      </FormSection>

      <div className="flex items-center gap-5 border-t pt-8">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
          Spara preferenser
        </Button>
      </div>
    </form>
  )
}
