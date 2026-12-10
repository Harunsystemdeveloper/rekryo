import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OnboardingWizard } from '@/components/onboarding/onboarding-wizard'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Konfigurera din profil · Rekryo' }

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/login')
  if (profile.onboarding_complete) redirect('/dashboard')

  const isRecruiter = profile.user_type === 'recruiter'

  return (
    <div className="w-full max-w-xl">
      <div className="mb-8">
        <p className="mb-2 text-sm text-muted-foreground">Välkommen till Rekryo</p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {isRecruiter ? 'Kom igång med rätt kandidater' : 'Kom igång med ditt nästa jobb'}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Tre korta steg, ungefär två minuter. Du kan ändra allt senare i din profil.
        </p>
      </div>

      <OnboardingWizard profile={profile} />

      <p className="mt-10 text-sm text-muted-foreground">
        Vill du inte fortsätta? Du kan ladda ner dina uppgifter eller radera kontot under{' '}
        <Link href="/settings/privacy" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
          Integritet &amp; GDPR
        </Link>
        .
      </p>
    </div>
  )
}
