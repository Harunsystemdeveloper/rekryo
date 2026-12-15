import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) return supabaseResponse

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        )
      },
    },
  })

  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // Varje skyddad sida gör redan sin egen `if (!user) redirect('/login')`-koll
  // server-side (verifierat för samtliga), så middlewaren ska inte blockera
  // anonyma besökare via en allowlist. Det gjorde tidigare två saker fel:
  // dels bouncade okända URL:er till /login istället för att visa en riktig
  // 404-sida, dels blockerade det avsiktligt publika dynamiska sidor
  // (enskilda jobbannonser, företagsprofiler) som ska fungera utan konto.
  if (!user) return supabaseResponse

  // Inloggad på login/register — skicka vidare till dashboard.
  if (['/login', '/register'].includes(pathname)) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('user_type, onboarding_complete')
    .eq('id', user.id)
    .single()

  // Statiska marknadssidor ska gå att besöka även om onboarding inte är klar.
  const staticMarketingPages = ['/', '/about', '/pricing', '/privacy', '/terms', '/cookies', '/guidelines']
  const isStaticMarketingPage = staticMarketingPages.includes(pathname)
  // API-anrop omdirigeras aldrig: varje route kontrollerar själv inloggningen, och onboardingen
  // anropar API:t innan den är klar. Tidigare följde fetch omdirigeringen till /onboarding och
  // fick 200 med HTML, så valet att synas i talangpoolen sparades aldrig.
  const isApi = pathname.startsWith('/api/')
  // Export och radering ska gå att nå även för den som avbryter onboardingen (GDPR art. 15, 17)
  const isPrivacySettings = pathname === '/settings/privacy'
  // Granskningssidan för den som driver Rekryo nås via en signerad länk, oavsett inloggning
  const isAdminReview = pathname.startsWith('/admin/')

  if (profile && !profile.onboarding_complete && pathname !== '/onboarding' && !isStaticMarketingPage && !isApi && !isPrivacySettings && !isAdminReview) {
    return NextResponse.redirect(new URL('/onboarding', request.url))
  }

  if (pathname.startsWith('/recruiter') && profile?.user_type !== 'recruiter') {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  if (pathname.startsWith('/seeker') && profile?.user_type !== 'job_seeker') {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return supabaseResponse
}

// Next.js filer (kod, CSS, typsnitt) och bilder ska aldrig gå via proxyn. Utan matchern
// omdirigerades även dem till /onboarding för inloggade som inte är klara med onboardingen,
// så webbläsaren fick HTML i stället för JavaScript och CSS och sidan gick sönder.
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)',
  ],
}
