// Kandidatens namn och könade pronomen får inte nå matchningen: namn kan bära kön och
// ursprung och påverka poängen (GDPR art. 5 dataminimering, AI-förordningen art. 10).
// Namnfältet skickas aldrig, men CV-sammanfattningen skrivs av AI:n ur CV-texten och kan
// ändå innehålla namnet ("Anna har fem års erfarenhet...") eller "hon/han". Den här
// funktionen tvättar sammanfattningen både när den sparas och precis innan den skickas
// till matchningen, så att även äldre sparade sammanfattningar blir rena.

const PRONOUNS: Array<[RegExp, string]> = [
  [/\b(hon|han)\b/gi, 'hen'],
  [/\b(henne|honom)\b/gi, 'hen'],
  [/\b(hennes|hans)\b/gi, 'hens'],
  [/\b(she|he)\b/gi, 'they'],
  [/\b(her|him)\b/gi, 'them'],
  [/\b(hers|his)\b/gi, 'their'],
]

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Bokstäver inklusive å, ä, ö och accenter räknas som ordtecken, så att "Åsa" inte matchar inuti ett annat ord
const WORD = 'A-Za-zÀ-ÖØ-öø-ÿ'

export function anonymizeSummary(summary: string | null | undefined, fullName?: string | null): string | null {
  if (!summary) return summary ?? null
  let text = summary
  const tokens = (fullName ?? '')
    .split(/[\s-]+/)
    .map(t => t.trim())
    .filter(t => t.length >= 2)
  // Hela namnet först, sedan varje del för sig (förnamn, efternamn)
  const variants = [fullName?.trim(), ...tokens].filter((t): t is string => !!t && t.length >= 2)
  for (const v of variants) {
    const re = new RegExp(`(?<![${WORD}])${escapeRegExp(v)}(s)?(?![${WORD}])`, 'gi')
    text = text.replace(re, (_m, genitive) => (genitive ? 'kandidatens' : 'kandidaten'))
  }
  for (const [re, replacement] of PRONOUNS) text = text.replace(re, replacement)
  // "kandidaten kandidaten" när för- och efternamn stod efter varandra
  text = text
    .replace(/\bkandidaten(\s+kandidaten)+\b/gi, 'kandidaten')
    .replace(/\bkandidatens(\s+kandidatens)+\b/gi, 'kandidatens')
  // Versal i början av meningen
  return text.replace(
    /(^|[.!?]\s+)(kandidatens|kandidaten|hens|hen|they|them|their)\b/g,
    (_m, p: string, w: string) => `${p}${w[0].toUpperCase()}${w.slice(1)}`
  )
}
