import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getAd } from '@/lib/jobtech'
import { formatShortDate } from '@/lib/utils'

// En annons från Arbetsförmedlingen visad inne i Rekryo, så att kandidaten kan läsa den utan
// att lämna sidan. Källan står tydligt och originalannonsen är en diskret länk, eftersom det
// är där man ansöker.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const ad = await getAd(id)
  return { title: ad?.title ?? 'Annons' }
}

export default async function AfJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const ad = await getAd(id)
  if (!ad) notFound()

  const meta = [
    ad.employer,
    ad.municipality,
    ad.workingHours,
    ad.employmentType,
    ad.deadline ? `Sista dag ${formatShortDate(ad.deadline)}` : null,
  ].filter(Boolean).join(' · ')

  return (
    <article className="mx-auto max-w-3xl">
      <Link href="/seeker/jobs?kalla=af" className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2">
        Lediga jobb
      </Link>

      <header className="mt-4 flex items-start gap-4">
        {ad.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ad.logoUrl} alt="" className="h-12 w-12 flex-shrink-0 rounded-md bg-white object-contain p-1 ring-1 ring-border" />
        )}
        <div className="min-w-0">
          <h1 className="text-[1.75rem] font-medium leading-tight tracking-[-0.02em]">{ad.title}</h1>
          {meta && <p className="mt-1.5 text-sm text-muted-foreground">{meta}</p>}
        </div>
      </header>

      {ad.skills.length > 0 && (
        <p className="mt-6 text-sm">
          <span className="text-muted-foreground">Efterfrågas: </span>{ad.skills.join(', ')}
        </p>
      )}

      <div className="mt-8 whitespace-pre-line border-t pt-8 leading-relaxed">
        {ad.description || 'Annonsen saknar beskrivning.'}
      </div>

      <footer className="mt-10 border-t pt-6 text-sm text-muted-foreground">
        <p>
          Källa: Arbetsförmedlingen ·{' '}
          <a href={ad.url} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-foreground hover:underline">
            Visa originalannonsen
          </a>
        </p>
        <p className="mt-1">Du ansöker hos arbetsgivaren via originalannonsen. Rekryo sparar inte annonsen.</p>
      </footer>
    </article>
  )
}
