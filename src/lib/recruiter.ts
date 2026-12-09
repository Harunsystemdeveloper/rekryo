import type { SupabaseClient } from '@supabase/supabase-js'

// Under betan godkänns rekryterare manuellt innan de får se talangpoolen, skriva till
// personer där eller bjuda in dem (migration 0028). Stänger säkert: saknas kolumnen eller
// raden räknas rekryteraren som inte godkänd.
export async function isVerifiedRecruiter(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await admin
    .from('profiles')
    .select('user_type, recruiter_verified')
    .eq('id', userId)
    .maybeSingle()
  if (error || !data) return false
  return data.user_type === 'recruiter' && data.recruiter_verified === true
}

export const UNVERIFIED_RECRUITER_MESSAGE =
  'Talangpoolen öppnas när ditt rekryterarkonto är godkänt. Under betan godkänner vi rekryterare manuellt för att skydda kandidaterna.'
