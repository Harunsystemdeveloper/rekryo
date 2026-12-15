import type { SupabaseClient } from '@supabase/supabase-js'
import { PRIVACY_EMAIL } from '@/lib/site'

// Godkända rekryterare får publicera annonser (0029), se talangpoolen, skriva till personer
// där och bjuda in dem (0028). Sedan 2026-12-15 godkänns rekryterare manuellt: den som driver
// Rekryo får ett mejl när en ny rekryterare har bekräftat sin e-post och godkänner via
// granskningssidan (/admin/rekryterare/[id]). Stänger säkert: saknas kolumnen eller raden
// räknas rekryteraren som inte godkänd.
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
  `Under betan granskar vi varje nytt rekryterarkonto innan annonser publiceras, för att skydda kandidaterna mot falska annonser. Du kan redan nu skriva annonser; de publiceras när kontot är godkänt, och då får du ett mejl. Fyll gärna i företagsprofilen, så går granskningen snabbare. Frågor? Mejla ${PRIVACY_EMAIL}.`

export const JOB_SAVED_PENDING_MESSAGE = 'Annonsen är sparad och publiceras när ditt konto är godkänt.'
