import { NextResponse } from 'next/server'

// Arbetsgivarnas logotyper från Arbetsförmedlingen hämtas via vår server, så att besökarens
// IP-adress inte skickas till Arbetsförmedlingen (integritetspolicyn lovar att inga
// uppgifter om användaren går dit). Bara adresser i deras logotyp-API tas emot, bara bilder
// skickas vidare, och svaret cachas ett dygn.

const ALLOWED_PREFIX = 'https://arbetsformedlingen.se/rest/employer-logo-api/'
const MAX_BYTES = 512 * 1024

export async function GET(req: Request) {
  const src = new URL(req.url).searchParams.get('src') ?? ''
  if (!src.startsWith(ALLOWED_PREFIX) || src.includes('..')) {
    return new NextResponse(null, { status: 400 })
  }

  try {
    const res = await fetch(src, { signal: AbortSignal.timeout(5000), next: { revalidate: 86400 } })
    const type = res.headers.get('content-type') ?? ''
    if (!res.ok || !/^image\/(png|jpe?g|gif|webp)$/.test(type.split(';')[0].trim())) {
      return new NextResponse(null, { status: 404 })
    }
    const body = await res.arrayBuffer()
    if (body.byteLength > MAX_BYTES) return new NextResponse(null, { status: 413 })
    return new NextResponse(body, {
      headers: {
        'Content-Type': type,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return new NextResponse(null, { status: 502 })
  }
}
