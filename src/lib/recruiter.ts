import type { SupabaseClient } from '@supabase/supabase-js'
import { PRIVACY_EMAIL } from '@/lib/site'

// Godkända rekryterare får publicera annonser (0029), se talangpoolen, skriva till personer
// där och bjuda in dem (0028). Sedan 2026-12-10 godkänns rekryterare automatiskt vid
// registreringen (/api/auth/register); godkännandet kan dras in för den som missbrukar
// tjänsten. Stänger säkert: saknas kolumnen eller raden räknas rekryteraren som inte godkänd.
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

// Hur en rekryterare blir godkänd. Visas på dashboarden och när en annons sparas som pausad.
export const VERIFICATION_REQUEST_MESSAGE =
  `Dina annonser publiceras när ditt konto är godkänt. Vi godkänner rekryterare manuellt för att skydda kandidaterna mot falska annonser. Mejla ${PRIVACY_EMAIL} från din jobbadress med ditt namn, företaget och organisationsnumret, så hör vi av oss.`

export const JOB_SAVED_PENDING_MESSAGE = 'Annonsen är sparad och publiceras när ditt konto är godkänt.'
