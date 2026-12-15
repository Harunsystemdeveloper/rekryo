import { createAdminClient } from '@/lib/supabase/server'
import { sendOperatorAlert } from '@/lib/email'
import { recruiterReviewUrl } from '@/lib/admin-link'

// Mejl till den som driver Rekryo. Skickas efter svaret (via after()), så att ett fel här
// aldrig stoppar en registrering eller en annons.

// En ny rekryterare har bekräftat sin e-post och väntar på godkännande
export async function alertNewRecruiter(userId: string, email: string) {
  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('full_name, user_type, recruiter_verified').eq('id', userId).maybeSingle()
  if (profile?.user_type !== 'recruiter' || profile.recruiter_verified) return
  await sendOperatorAlert({
    subject: 'Ny rekryterare väntar på godkännande',
    lines: [
      `${profile.full_name ?? 'Okänt namn'} (${email}) har skapat ett rekryterarkonto.`,
      'Annonser från kontot sparas som pausade, och talangpoolen är stängd, tills du har godkänt det.',
    ],
    link: recruiterReviewUrl(userId),
    linkLabel: 'Granska rekryteraren',
  })
}

// En annons har skapats: du ser vad som publiceras och kan stänga av rekryteraren direkt
export async function alertNewJob(job: { id: string; title: string; status: string; recruiter_id: string }) {
  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('full_name').eq('id', job.recruiter_id).maybeSingle()
  await sendOperatorAlert({
    subject: job.status === 'active' ? `Ny annons publicerad: ${job.title}` : `Ny annons väntar: ${job.title}`,
    lines: [
      `${profile?.full_name ?? 'En rekryterare'} har skapat annonsen "${job.title}".`,
      job.status === 'active'
        ? 'Annonsen är publicerad eftersom rekryteraren är godkänd.'
        : 'Annonsen är pausad tills rekryteraren är godkänd.',
    ],
    link: recruiterReviewUrl(job.recruiter_id),
    linkLabel: 'Granska rekryteraren',
  })
}

// Någon har anmält en annons
export async function alertReportedJob(job: { id: string; title: string; recruiter_id: string }, reason: string, reporter: string) {
  await sendOperatorAlert({
    subject: `Anmäld annons: ${job.title}`,
    lines: [
      `Annonsen "${job.title}" har anmälts av ${reporter}.`,
      `Anledning: ${reason}`,
      `Annons-id: ${job.id}`,
    ],
    link: recruiterReviewUrl(job.recruiter_id),
    linkLabel: 'Granska rekryteraren',
  })
}
