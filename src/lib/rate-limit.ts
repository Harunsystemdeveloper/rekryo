import { createAdminClient } from '@/lib/supabase/server'

// Rate limiting med en delad räknare i databasen (migration 0027). Räknaren i minnet
// räckte inte på Vercel, där varje instans har eget minne som nollställs ofta.
//
// Om databasfunktionen saknas (migrationen inte körd) eller anropet misslyckas används
// räknaren i minnet som reserv, så att en databasstörning inte stänger tjänsten.

const memory = new Map<string, number[]>()
let warned = false

function memoryLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const timestamps = (memory.get(key) ?? []).filter(t => now - t < windowMs)
  if (timestamps.length >= limit) return false
  timestamps.push(now)
  memory.set(key, timestamps)
  return true
}

/**
 * Returnerar true om anropet tillåts, false om gränsen är nådd.
 * @param key      Unik nyckel, t.ex. "analyze-cv:<användar-id>" eller "demo:<ip>"
 * @param limit    Högsta antal anrop inom fönstret
 * @param windowMs Fönstrets längd i millisekunder (standard en timme)
 */
export async function rateLimit(key: string, limit = 20, windowMs = 60 * 60 * 1000): Promise<boolean> {
  try {
    const { data, error } = await createAdminClient().rpc('rate_limit_hit', {
      p_key: key,
      p_limit: limit,
      p_window_seconds: Math.max(1, Math.round(windowMs / 1000)),
    })
    if (error) throw error
    return data === true
  } catch (error) {
    if (!warned) {
      console.error('[rate-limit] delad räknare otillgänglig, använder minnet:', error instanceof Error ? error.message : error)
      warned = true
    }
    return memoryLimit(key, limit, windowMs)
  }
}

// IP-adressen för anonyma anrop. Vercel sätter x-forwarded-for med klientens adress först.
export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || req.headers.get('x-real-ip') || 'unknown'
}

// Räknarna innehåller IP-adresser och användar-id i nyckeln, så de får inte ligga kvar.
// Det längsta fönstret är en timme; allt äldre än ett dygn tas bort av det dagliga cron-jobbet.
export const RATE_LIMIT_RETENTION_MS = 24 * 60 * 60 * 1000

export async function pruneRateLimits(): Promise<void> {
  const cutoff = new Date(Date.now() - RATE_LIMIT_RETENTION_MS).toISOString()
  const { error } = await createAdminClient().from('rate_limits').delete().lt('window_start', cutoff)
  if (error) console.error('[rate-limit] rensning misslyckades:', error.message)
}

// Vid kontoradering: räknare vars nyckel slutar med användarens id, t.ex. "analyze-cv:<id>"
export async function deleteRateLimitsForUser(userId: string): Promise<void> {
  const { error } = await createAdminClient().from('rate_limits').delete().like('key', `%:${userId}`)
  if (error) console.error('[rate-limit] radering för användare misslyckades:', error.message)
}
