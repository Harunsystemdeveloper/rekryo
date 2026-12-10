import { createClient, createAdminClient } from '@/lib/supabase/server'
import { isVerifiedRecruiter } from '@/lib/recruiter'
import { redirect, notFound } from 'next/navigation'
import { CandidatesClient } from '@/components/recruiter/candidates-client'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Kandidater' }

export default async function CandidatesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: job } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .eq('recruiter_id', user.id)
    .single()

  if (!job) notFound()

  const { data: applications } = await supabase
    .from('applications')
    .select('*, seeker:profiles(id, full_name, avatar_url, headline, location)')
    .eq('job_id', id)
    .order('match_score', { ascending: false, nullsFirst: false })

  const { data: shortlisted } = await supabase
    .from('shortlist')
    .select('application_id')
    .eq('recruiter_id', user.id)

  const shortlistedIds = new Set(shortlisted?.map(s => s.application_id) ?? [])
  const appliedSeekerIds = new Set((applications ?? []).map(a => a.seeker_id))

  // CV-uppgifterna hämtas med service role: RLS på cv_profiles släpper bara fram den egna
  // raden, så med rekryterarens klient blev listan tom och kandidaterna saknade kompetenser.
  // Ägarskapet till jobbet är kontrollerat ovan och urvalet begränsas till de som sökt just
  // detta jobb, samma avgränsning som AI-matchningen använder.
  const seekerIds = [...appliedSeekerIds]
  const { data: cvProfiles } = seekerIds.length > 0
    ? await createAdminClient()
        .from('cv_profiles')
        .select('seeker_id, skills, experience_years, ai_summary, languages, cv_url')
        .in('seeker_id', seekerIds)
    : { data: [] }
  const cvMap = new Map((cvProfiles ?? []).map(cv => [cv.seeker_id, cv]))

  // Suggested: seekers who have NOT applied but whose skills overlap with the job
  let suggestedProfiles: {
    id: string; full_name: string | null; avatar_url: string | null
    headline: string | null; location: string | null
    cv: { skills: string[] | null; experience_years: number | null } | null
    overlap: number
  }[] = []

  // Förslag ur talangpoolen bara för godkända rekryterare (0028)
  if (job.skills_required?.length && await isVerifiedRecruiter(createAdminClient(), user.id)) {
    // Rekryteraren har ingen läsrätt till andras cv_profiles, så med den egna klienten blev
    // listan alltid tom. Admin-klienten hämtar samma fält som talangpoolssidan och bara för
    // dem som valt att synas; CV-text, CV-fil och kontaktuppgifter hämtas aldrig.
    const { data: cvMatches } = await createAdminClient()
      .from('cv_profiles')
      .select('seeker_id, skills, experience_years, seeker:profiles(id, full_name, avatar_url, headline, location)')
      .overlaps('skills', job.skills_required)
      .eq('talent_pool_visible', true)
      .limit(20)

    suggestedProfiles = (cvMatches ?? [])
      .filter(cv => !appliedSeekerIds.has(cv.seeker_id))
      .map(cv => {
        const seeker = Array.isArray(cv.seeker) ? cv.seeker[0] : cv.seeker
        return {
          id: cv.seeker_id,
          full_name: seeker?.full_name ?? null,
          avatar_url: seeker?.avatar_url ?? null,
          headline: seeker?.headline ?? null,
          location: seeker?.location ?? null,
          cv: { skills: cv.skills, experience_years: cv.experience_years },
          overlap: (cv.skills ?? []).filter((s: string) => job.skills_required!.includes(s)).length,
        }
      })
      .sort((a, b) => b.overlap - a.overlap)
      .slice(0, 5)
  }

  return (
    <CandidatesClient
      job={job}
      applications={(applications ?? []).map(a => ({
        ...a,
        is_shortlisted: shortlistedIds.has(a.id),
        cv: cvMap.get(a.seeker_id) ?? null,
      }))}
      recruiterId={user.id}
      suggestedProfiles={suggestedProfiles}
    />
  )
}
