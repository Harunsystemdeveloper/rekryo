import { WORK_TYPE_LABEL } from '@/lib/utils'
import type { SeekerPreferences } from '@/types/database'

export type PreferenceFields = Pick<SeekerPreferences, 'locations' | 'roles' | 'min_salary' | 'work_types'>

// Samma formulering i chatten, på sidan Jobbpreferenser och i bevakningsmejlet
export function describePreferences(p: PreferenceFields): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = []
  if (p.roles.length) rows.push({ label: 'Roll', value: p.roles.join(', ') })
  if (p.locations.length) rows.push({ label: 'Ort', value: p.locations.join(', ') })
  if (p.work_types.length) rows.push({ label: 'Arbetsform', value: p.work_types.map(w => WORK_TYPE_LABEL[w] ?? w).join(', ') })
  if (p.min_salary) rows.push({ label: 'Lägsta lön', value: `${p.min_salary.toLocaleString('sv-SE')} kr/mån` })
  return rows
}
