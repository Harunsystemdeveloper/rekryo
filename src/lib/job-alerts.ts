// Gemensamt för jobbevakningarna: veckodagar, gränser och dagens veckodag i Sverige.

export const MAX_ALERTS_PER_SEEKER = 3

// ISO-veckodag: 1 = måndag ... 7 = söndag
export const WEEKDAY_LABELS: Record<number, string> = {
  1: 'måndag', 2: 'tisdag', 3: 'onsdag', 4: 'torsdag', 5: 'fredag', 6: 'lördag', 7: 'söndag',
}

export interface JobAlert {
  id: string
  weekday: number
  query: string | null
  location: string | null
  active: boolean
  last_sent_at: string | null
  created_at: string
}

export function todayWeekdayInSweden(now = new Date()): number {
  const name = now.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'Europe/Stockholm' })
  return ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].indexOf(name) + 1
}

// "Varje måndag, frontendutvecklare i Göteborg" eller "Varje måndag, utifrån din profil"
export function describeAlert(a: Pick<JobAlert, 'weekday' | 'query' | 'location'>): string {
  const what = [a.query, a.location ? `i ${a.location}` : null].filter(Boolean).join(' ')
  return `Varje ${WEEKDAY_LABELS[a.weekday]}, ${what || 'utifrån din profil och dina preferenser'}`
}
