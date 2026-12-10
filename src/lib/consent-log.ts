import { createAdminClient } from '@/lib/supabase/server'

// Loggar att ett samtycke lämnats eller återkallats (0034). Ett fel här får inte stoppa
// själva ändringen: användarens val ska alltid gälla, även om loggningen misslyckas.
export async function logConsentEvent(
  userId: string,
  consentType: 'talent_pool' | 'demographics',
  action: 'given' | 'withdrawn',
  consentVersion?: string,
) {
  const { error } = await createAdminClient().from('consent_events').insert({
    user_id: userId,
    consent_type: consentType,
    action,
    consent_version: consentVersion ?? null,
  })
  if (error) console.error('[consent-log] insert failed:', error.message)
}
