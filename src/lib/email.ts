import { Resend } from 'resend'
import { EMAIL_FROM, PRIVACY_EMAIL, SITE_URL } from '@/lib/site'

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null

const FROM = EMAIL_FROM
const BASE_URL = SITE_URL

// Namn och jobbtitlar skrivs av användare och får aldrig tolkas som HTML i ett mejl som
// skickas från vår domän — annars kan t.ex. ett namn som <a href="…">Verifiera kontot</a>
// bli en äkta phishinglänk. Escapa ALLT användarstyrt innehåll som läggs in i mallarna.
function esc(value: string): string {
  return value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

// Returnerar om mejlet faktiskt skickades. De flesta utskick är best effort och ignorerar
// svaret, men verifieringsmejlet måste fram för att kontot ska gå att använda.
async function send(options: Parameters<Resend['emails']['send']>[0]): Promise<boolean> {
  if (!resend) return false
  // Resend begränsar antalet anrop per sekund. Registrerar sig många samtidigt (t.ex. en
  // testgrupp) kan ett mejl nekas tillfälligt; då försöker vi igen i stället för att
  // registreringen misslyckas.
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      // Resend kastar inte vid API-fel (t.ex. overifierad avsändardomän) utan returnerar error
      const { error } = await resend.emails.send(options)
      if (!error) return true
      if (error.name === 'rate_limit_exceeded' && attempt < 4) {
        await new Promise(resolve => setTimeout(resolve, 700 * attempt + Math.random() * 500))
        continue
      }
      console.error('[email] send failed:', error.name, error.message)
      return false
    } catch (err) {
      console.error('[email] send failed:', err)
      return false
    }
  }
  return false
}

export async function sendNewApplicationEmail({
  recruiterEmail,
  recruiterName,
  seekerName,
  jobTitle,
  jobId,
}: {
  recruiterEmail: string
  recruiterName: string
  seekerName: string
  jobTitle: string
  jobId: string
}) {
  await send({
    from: FROM,
    to: recruiterEmail,
    subject: `Ny ansökan till ${jobTitle}`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111">
        <h2 style="margin-bottom:8px">Ny ansökan 📬</h2>
        <p>Hej ${esc(recruiterName)},</p>
        <p><strong>${esc(seekerName)}</strong> har sökt tjänsten <strong>${esc(jobTitle)}</strong>.</p>
        <p>
          <a href="${BASE_URL}/recruiter/jobs/${jobId}/candidates"
             style="display:inline-block;background:#6d28d9;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
            Granska ansökan
          </a>
        </p>
        <p style="color:#666;font-size:13px">Rekryo · AI-driven jobbmatchning för den svenska arbetsmarknaden</p>
      </div>
    `,
  })
}

export async function sendStatusUpdateEmail({
  seekerEmail,
  seekerName,
  jobTitle,
  newStatus,
  jobId,
}: {
  seekerEmail: string
  seekerName: string
  jobTitle: string
  newStatus: string
  jobId: string
}) {
  const statusLabels: Record<string, string> = {
    reviewed: 'Granskad',
    shortlisted: 'Shortlistad — du är ett steg närmre!',
    accepted: 'Accepterad — grattis!',
    rejected: 'Ej aktuell den här gången',
  }

  const label = statusLabels[newStatus]
  if (!label) return

  const isPositive = newStatus === 'shortlisted' || newStatus === 'accepted'

  await send({
    from: FROM,
    to: seekerEmail,
    subject: `Din ansökan till ${jobTitle}: ${label}`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111">
        <h2 style="margin-bottom:8px">${isPositive ? '🎉' : '📋'} Uppdatering på din ansökan</h2>
        <p>Hej ${esc(seekerName)},</p>
        <p>Din ansökan till <strong>${esc(jobTitle)}</strong> har fått statusen: <strong>${label}</strong>.</p>
        ${newStatus === 'accepted' ? '<p>Rekryteraren kommer att höra av sig till dig inom kort.</p>' : ''}
        ${newStatus === 'rejected' ? '<p>Ge inte upp — det finns fler jobb som matchar din profil.</p>' : ''}
        <p>
          <a href="${BASE_URL}/seeker/jobs/${jobId}"
             style="display:inline-block;background:#6d28d9;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
            Visa jobbet
          </a>
        </p>
        <p style="color:#666;font-size:13px">Rekryo · AI-driven jobbmatchning för den svenska arbetsmarknaden</p>
      </div>
    `,
  })
}

export async function sendVerificationEmail({ email, link }: { email: string; link: string }) {
  return send({
    from: FROM,
    to: email,
    subject: 'Bekräfta din e-postadress för Rekryo',
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111">
        <h2 style="margin-bottom:8px">Bekräfta din e-postadress</h2>
        <p>Klicka på knappen för att aktivera ditt Rekryo-konto.</p>
        <p>
          <a href="${link}"
             style="display:inline-block;background:#6d28d9;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
            Bekräfta e-postadress
          </a>
        </p>
        <p style="color:#666;font-size:13px">Har du inte skapat något konto kan du bortse från det här mejlet.</p>
        <p style="color:#666;font-size:13px">Rekryo · AI-driven jobbmatchning för den svenska arbetsmarknaden</p>
      </div>
    `,
  })
}

export async function sendWelcomeEmail({
  email,
  name,
  userType,
}: {
  email: string
  name: string
  userType: 'job_seeker' | 'recruiter'
}) {
  const isSeeker = userType === 'job_seeker'
  const dashboardUrl = `${BASE_URL}/dashboard`

  await send({
    from: FROM,
    to: email,
    subject: 'Välkommen till Rekryo!',
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111">
        <h2 style="margin-bottom:8px">Välkommen, ${esc(name)}! 🎉</h2>
        <p>Ditt konto är nu aktivt. ${isSeeker
          ? 'Du kan nu ladda upp ditt CV och börja matcha mot jobb med hjälp av AI.'
          : 'Under betan granskar vi varje nytt rekryterarkonto innan annonser publiceras, för att skydda kandidaterna mot falska annonser. Du kan redan nu fylla i företagsprofilen och skriva annonser; de publiceras när kontot är godkänt, och då får du ett mejl.'
        }</p>
        <p>
          <a href="${dashboardUrl}"
             style="display:inline-block;background:#6d28d9;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
            Gå till din dashboard
          </a>
        </p>
        <p style="color:#666;font-size:13px">Rekryo · AI-driven jobbmatchning för den svenska arbetsmarknaden</p>
      </div>
    `,
  })
}

export async function sendNewMessageEmail({
  recipientEmail,
  recipientName,
  senderName,
}: {
  recipientEmail: string
  recipientName: string
  senderName: string
}) {
  await send({
    from: FROM,
    to: recipientEmail,
    subject: `Nytt meddelande från ${senderName}`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111">
        <h2 style="margin-bottom:8px">Nytt meddelande 💬</h2>
        <p>Hej ${esc(recipientName)},</p>
        <p><strong>${esc(senderName)}</strong> har skickat dig ett meddelande på Rekryo.</p>
        <p>
          <a href="${BASE_URL}/messages"
             style="display:inline-block;background:#6d28d9;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
            Läs meddelandet
          </a>
        </p>
        <p style="color:#666;font-size:13px">Rekryo · AI-driven jobbmatchning för den svenska arbetsmarknaden</p>
      </div>
    `,
  })
}

// Jobbevakning: saklig lista med de bästa nya jobben. Allt användar- och annonsstyrt
// innehåll escapas. Avregistreringen går via en sida med en knapp (mejlfilter som förhandsladdar
// länkar ska inte kunna stänga av bevakningen) och via List-Unsubscribe för one-click.
export async function sendJobAlertEmail({
  to,
  firstName,
  weekdayLabel,
  jobs,
  unsubscribeToken,
}: {
  to: string
  firstName: string | null
  weekdayLabel: string
  jobs: { title: string; company: string | null; location: string | null; score: number; reason: string; href: string; source: 'rekryo' | 'af' }[]
  unsubscribeToken: string
}): Promise<boolean> {
  const unsubscribePage = `${BASE_URL}/job-alerts/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`
  const oneClick = `${BASE_URL}/api/job-alerts/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`
  const subject = jobs.length === 1 ? '1 nytt jobb som matchar din profil' : `${jobs.length} nya jobb som matchar din profil`

  const rows = jobs.map(j => {
    const meta = [j.company, j.location].filter(Boolean).map(v => esc(v!)).join(' · ')
    return `
      <tr><td style="padding:16px 0;border-top:1px solid #e5e5e5">
        <a href="${BASE_URL}${j.href}" style="color:#111;font-size:16px;font-weight:600;text-decoration:none">${esc(j.title)}</a>
        <div style="color:#555;font-size:14px;margin-top:2px">${meta}${meta ? ' · ' : ''}${j.score} av 100</div>
        ${j.reason ? `<div style="color:#222;font-size:14px;margin-top:6px;line-height:1.5">${esc(j.reason)}</div>` : ''}
        ${j.source === 'af' ? '<div style="color:#777;font-size:12px;margin-top:6px">Källa: Arbetsförmedlingen</div>' : ''}
      </td></tr>`
  }).join('')

  return send({
    from: FROM,
    to,
    subject,
    headers: {
      'List-Unsubscribe': `<${oneClick}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111">
        <p style="font-size:15px">Hej${firstName ? ` ${esc(firstName)}` : ''},</p>
        <p style="font-size:15px;line-height:1.5">Här är nya jobb sedan förra veckan som Rekryo har bedömt mot din profil och dina preferenser.</p>
        <table style="width:100%;border-collapse:collapse;border-bottom:1px solid #e5e5e5">${rows}</table>
        <p style="color:#555;font-size:13px;line-height:1.5;margin-top:24px">
          Du får det här mejlet varje ${esc(weekdayLabel)} eftersom du har en jobbevakning i Rekryo.
          Poängen är AI:ns bedömning och bara ett stöd.<br>
          <a href="${BASE_URL}/seeker/preferences" style="color:#555">Ändra bevakningen</a> ·
          <a href="${unsubscribePage}" style="color:#555">Avsluta bevakningen</a>
        </p>
      </div>
    `,
  })
}

// Notiser till den som driver Rekryo, t.ex. när en ny rekryterare behöver granskas.
// Adressen kan sättas med OPERATOR_ALERT_EMAIL; annars används kontaktadressen.
export async function sendOperatorAlert({
  subject,
  lines,
  link,
  linkLabel,
}: {
  subject: string
  lines: string[]
  link?: string
  linkLabel?: string
}): Promise<boolean> {
  const to = process.env.OPERATOR_ALERT_EMAIL ?? PRIVACY_EMAIL
  return send({
    from: FROM,
    to,
    subject: `[Rekryo] ${subject}`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111">
        ${lines.map(l => `<p style="margin:0 0 8px">${esc(l)}</p>`).join('')}
        ${link ? `<p style="margin-top:16px"><a href="${link}" style="display:inline-block;background:#6d28d9;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">${esc(linkLabel ?? 'Öppna')}</a></p>` : ''}
        <p style="color:#666;font-size:13px">Länken är personlig och gäller i 30 dagar. Vidarebefordra den inte.</p>
      </div>
    `,
  })
}

export async function sendRecruiterApprovedEmail({ email, name }: { email: string; name: string }) {
  await send({
    from: FROM,
    to: email,
    subject: 'Ditt rekryterarkonto är godkänt',
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#111">
        <h2 style="margin-bottom:8px">Ditt konto är godkänt</h2>
        <p>Hej ${esc(name)},</p>
        <p>Ditt rekryterarkonto på Rekryo är nu godkänt. Annonser du har sparat är publicerade, och du kan söka i talangpoolen.</p>
        <p>
          <a href="${BASE_URL}/recruiter/jobs"
             style="display:inline-block;background:#6d28d9;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
            Gå till dina annonser
          </a>
        </p>
        <p style="color:#666;font-size:13px">Rekryo · AI-driven jobbmatchning för den svenska arbetsmarknaden</p>
      </div>
    `,
  })
}
