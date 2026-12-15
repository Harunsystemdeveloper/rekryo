import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/server'
import { isValidReviewSignature } from '@/lib/admin-link'
import { Button } from '@/components/ui/button'

// Granskning av en rekryterare, för den som driver Rekryo. Nås bara via den signerade länken
// i mejlet (src/lib/operator-alerts.ts). Godkännandet görs med en knapp (POST), så att ett
// mejlfilter som förhandsladdar länkar inte kan godkänna någon av misstag.
export const metadata: Metadata = { title: 'Granska rekryterare', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const fmt = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' }) : '–')

export default async function RecruiterReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ exp?: string; sig?: string; klart?: string }>
}) {
  const { id } = await params
  const { exp, sig, klart } = await searchParams
  if (!/^[0-9a-f-]{36}$/i.test(id) || !isValidReviewSignature(id, exp, sig)) notFound()

  const admin = createAdminClient()
  const [{ data: profile }, { data: auth }, { data: company }, { data: jobs }] = await Promise.all([
    admin.from('profiles').select('user_type, full_name, headline, location, website, recruiter_verified, created_at').eq('id', id).maybeSingle(),
    admin.auth.admin.getUserById(id),
    admin.from('company_profiles').select('company_name, website, industry, location, description').eq('recruiter_id', id).maybeSingle(),
    admin.from('jobs').select('id, title, status, created_at').eq('recruiter_id', id).order('created_at', { ascending: false }).limit(20),
  ])
  if (profile?.user_type !== 'recruiter') notFound()

  const rows: [string, string][] = [
    ['Namn', profile.full_name ?? '–'],
    ['E-post', auth.user?.email ?? '–'],
    ['E-post bekräftad', auth.user?.email_confirmed_at ? fmt(auth.user.email_confirmed_at) : 'Nej'],
    ['Rubrik', profile.headline ?? '–'],
    ['Ort', profile.location ?? '–'],
    ['Webbplats', profile.website ?? '–'],
    ['Företag', company?.company_name ?? 'Ingen företagsprofil ännu'],
    ['Företagets webbplats', company?.website ?? '–'],
    ['Bransch', company?.industry ?? '–'],
    ['Konto skapat', fmt(profile.created_at)],
  ]

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <p className="text-sm text-muted-foreground">Granskning, bara för den som driver Rekryo</p>
      <h1 className="mt-1 text-2xl font-semibold">{profile.full_name ?? 'Rekryterare'}</h1>
      <p className="mt-2 text-sm">
        Status:{' '}
        <strong>{profile.recruiter_verified ? 'Godkänd' : 'Väntar på godkännande'}</strong>
      </p>

      {klart && (
        <p role="status" className="mt-4 rounded-md border border-border bg-muted px-4 py-3 text-sm">
          {klart === 'approve' ? 'Rekryteraren är godkänd och pausade annonser är publicerade.' : 'Godkännandet är indraget och aktiva annonser är pausade.'}
        </p>
      )}

      <dl className="mt-6 divide-y border-y text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[11rem_1fr] gap-4 py-2.5">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="break-words">{v}</dd>
          </div>
        ))}
      </dl>

      {company?.description && (
        <div className="mt-6">
          <h2 className="text-sm font-semibold">Företagsbeskrivning</h2>
          <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{company.description}</p>
        </div>
      )}

      <div className="mt-6">
        <h2 className="text-sm font-semibold">Annonser ({jobs?.length ?? 0})</h2>
        {jobs?.length ? (
          <ul className="mt-2 space-y-1 text-sm">
            {jobs.map(j => (
              <li key={j.id}>
                {j.title} <span className="text-muted-foreground">· {j.status === 'active' ? 'publicerad' : j.status === 'paused' ? 'pausad' : 'stängd'} · {fmt(j.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">Inga annonser ännu.</p>
        )}
      </div>

      <p className="mt-8 text-sm text-muted-foreground">
        Kontrollera att personen företräder företaget, till exempel att e-postadressen hör till
        företagets domän eller genom att söka på företaget och organisationsnumret. Godkänn bara
        om du är säker.
      </p>

      <form method="post" action="/api/admin/recruiters" className="mt-4 flex flex-wrap gap-3">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="exp" value={exp} />
        <input type="hidden" name="sig" value={sig} />
        {!profile.recruiter_verified && (
          <Button type="submit" name="action" value="approve">Godkänn rekryteraren</Button>
        )}
        {profile.recruiter_verified && (
          <Button type="submit" name="action" value="revoke" variant="destructive">Dra in godkännandet och pausa annonserna</Button>
        )}
      </form>
    </main>
  )
}
