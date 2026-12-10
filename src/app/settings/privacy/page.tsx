import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PrivacySettingsClient } from '@/components/settings/privacy-settings-client'
import type { Metadata } from 'next'
import { PRIVACY_EMAIL } from '@/lib/site'

export const metadata: Metadata = { title: 'Integritet & GDPR' }

export default async function PrivacySettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('user_type').eq('id', user.id).single()

  // Kontaktadressen läses här: CONTACT_EMAIL finns bara på servern
  return <PrivacySettingsClient privacyEmail={PRIVACY_EMAIL} isSeeker={profile?.user_type === 'job_seeker'} />
}
