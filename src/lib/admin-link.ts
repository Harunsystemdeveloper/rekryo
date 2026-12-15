import { createHmac, timingSafeEqual } from 'node:crypto'
import { SITE_URL } from '@/lib/site'

// Granskningslänkar till den som driver Rekryo. Länken bär en signatur (HMAC) i stället för
// en inloggning, så att en rekryterare kan godkännas direkt från mejlet. Signaturen gäller
// bara den rekryteraren och bara i 30 dagar. Nyckeln är ADMIN_LINK_SECRET om den är satt,
// annars servicenyckeln, som redan bara finns på servern.
const VALID_MS = 30 * 24 * 60 * 60 * 1000

function secret(): string {
  const key = process.env.ADMIN_LINK_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) throw new Error('ADMIN_LINK_SECRET eller SUPABASE_SERVICE_ROLE_KEY saknas')
  return key
}

function mac(recruiterId: string, exp: number): string {
  return createHmac('sha256', secret()).update(`recruiter-review:${recruiterId}:${exp}`).digest('base64url')
}

export function recruiterReviewUrl(recruiterId: string): string {
  const exp = Date.now() + VALID_MS
  return `${SITE_URL}/admin/rekryterare/${recruiterId}?exp=${exp}&sig=${mac(recruiterId, exp)}`
}

export function isValidReviewSignature(recruiterId: string, exp: unknown, sig: unknown): boolean {
  const expires = Number(exp)
  if (!Number.isFinite(expires) || expires < Date.now() || typeof sig !== 'string') return false
  const expected = Buffer.from(mac(recruiterId, expires))
  const given = Buffer.from(sig)
  return expected.length === given.length && timingSafeEqual(expected, given)
}
