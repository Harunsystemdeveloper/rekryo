import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { PreferencesForm } from '@/components/seeker/preferences-form'
import type { PreferenceFields } from '@/lib/preferences'

export const metadata: Metadata = { title: 'Jobbpreferenser' }

export default async function PreferencesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data } = await supabase
    .from('seeker_preferences')
    .select('locations, roles, min_salary, work_types')
    .eq('seeker_id', user.id)
    .maybeSingle()

  const initial: PreferenceFields = data ?? { locations: [], roles: [], min_salary: null, work_types: [] }

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Jobbpreferenser</h1>
      <p className="mb-8 mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Karriärcoachen och dina jobbevakningar använder preferenserna när de söker jobb åt dig. Du kan också ändra dem genom att säga till coachen, till exempel &rdquo;jag vill bara jobba i Göteborg&rdquo;.
      </p>
      <PreferencesForm userId={user.id} initial={initial} />
    </div>
  )
}
