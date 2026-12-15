'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'

// "Varför vi bygger Rekryo" som en kortlek man scrollar sig igenom. Siffrorna kommer från
// SCB:s registerstatistik så som Realtid återger den (9 september 2026). Inga egna exempel.

const SOURCE = (
  <p className="mt-8 text-sm text-muted-foreground">
    Källa: SCB, registerbaserad statistik, via{' '}
    <a
      href="https://www.realtid.se/karriar-ledarskap/nyutexaminerade-har-svart-att-fa-jobb-varden-trotsar-trenden/"
      className="underline underline-offset-4 hover:text-foreground"
      target="_blank"
      rel="noopener noreferrer"
    >
      Realtid, 9 september 2026
    </a>
  </p>
)

const CARD =
  'rounded-2xl border border-border bg-card p-7 sm:p-10 ' +
  'shadow-[0_1px_2px_rgb(0_0_0/0.04),0_16px_40px_-20px_rgb(0_0_0/0.18)] ' +
  'dark:shadow-[0_1px_2px_rgb(0_0_0/0.3),0_16px_40px_-20px_rgb(0_0_0/0.6)]'

function Number({ i }: { i: number }) {
  return (
    <span className="mb-6 block text-sm tabular-nums text-muted-foreground" aria-hidden>
      {String(i + 1).padStart(2, '0')} / {String(BOOK.length).padStart(2, '0')}
    </span>
  )
}

const REDUCED = '(prefers-reduced-motion: reduce)'
const usePrefersReducedMotion = () =>
  useSyncExternalStore(
    onChange => {
      const mq = window.matchMedia(REDUCED)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  )

const BOOK: { title?: string; text: string; source?: boolean }[] = [
  {
    title: 'Den som söker jobb och den som anställer missar ofta varandra',
    text: 'Det har blivit svårare att få fäste på arbetsmarknaden efter examen. Samtidigt säger arbetsgivare att de inte hittar rätt kompetens. Båda sidor letar, men hittar inte fram till varandra.',
  },
  {
    text: 'Andelen nyutexaminerade som får fäste på arbetsmarknaden har sjunkit sedan 2022, både för högskolan och yrkeshögskolan.',
  },
  {
    text: 'Tolv månader efter examen syns en tydlig nedgång för dem som tog examen 2023 och 2024, inom alla inriktningar utom hälso- och sjukvård. På yrkeshögskolan är tappet störst inom data och it.',
    source: true,
  },
]

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/**
 * Sektionen låser sig medan man scrollar. Det översta kortet lyfts av och åker
 * upp, och texten på nästa kort tänds ord för ord i takt med scrollen. Allt styrs av
 * scrollpositionen, så det spelas baklänges när man scrollar upp. Värdena sätts direkt på
 * elementen (CSS-variabler och transform) för att slippa omrendering vid varje scrollhändelse.
 */
export function WhyCards() {
  const outer = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLDivElement | null)[]>([])
  const reduced = usePrefersReducedMotion()
  const n = BOOK.length

  useEffect(() => {
    if (reduced) return
    let frame = 0
    const update = () => {
      frame = 0
      const el = outer.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const scrollable = el.offsetHeight - window.innerHeight
      // 0 när sektionen låser sig, n - 1 när sista kortet ligger överst
      const p = clamp01(-rect.top / Math.max(1, scrollable)) * (n - 1)
      cards.current.forEach((card, i) => {
        if (!card) return
        const local = p - i
        if (local > 0) {
          // Kortet lyfts av: uppåt, lite vridet, tonas bort
          const t = clamp01(local)
          card.style.transform = `translateY(${-t * 115}%) rotate(${-t * 5}deg)`
          card.style.opacity = String(1 - t)
        } else {
          // Kortet ligger kvar i leken; djupet avgör förskjutning, storlek och ton
          const depth = -local
          card.style.transform = `translateY(calc(${-depth} * var(--stack-step))) scale(${1 - depth * 0.05})`
          card.style.opacity = String(Math.max(0.35, 1 - depth * 0.3))
        }
        // Texten tänds medan kortet blir det översta; första kortet är tänt från början
        const reveal = i === 0 ? 1 : clamp01((p - (i - 1)) / 0.85)
        card.style.setProperty('--r', String(reveal))
      })
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [reduced, n])

  const body = (c: (typeof BOOK)[number], animate: boolean) => {
    const words = c.text.split(' ')
    return (
      <>
        {c.title && (
          <h2 className="mb-5 text-balance text-2xl font-medium leading-[1.2] tracking-[-0.02em] sm:text-[2rem]">
            {c.title}
          </h2>
        )}
        <p className={`text-pretty text-foreground ${c.title ? 'text-base leading-[1.7] sm:text-lg' : 'text-xl leading-[1.5] sm:text-[1.65rem]'}`}>
          {animate
            ? words.map((w, k) => (
                <span
                  key={k}
                  // Varje ord tänds när --r passerar dess plats i meningen
                  style={{ opacity: `clamp(0.16, calc(var(--r, 1) * ${words.length} - ${k}), 1)` }}
                  className="transition-opacity duration-150"
                >
                  {w}{k < words.length - 1 ? ' ' : ''}
                </span>
              ))
            : c.text}
        </p>
        {c.source && SOURCE}
      </>
    )
  }

  if (reduced) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <p className="text-sm text-muted-foreground">Varför vi bygger Rekryo</p>
        {BOOK.map((c, i) => (
          <div key={i} className={CARD}><Number i={i} />{body(c, false)}</div>
        ))}
      </div>
    )
  }

  return (
    // Höjden avgör hur långt man scrollar per kort
    <div ref={outer} style={{ height: `${n * 85}svh` }} className="relative">
      <div className="sticky top-16 flex h-[calc(100svh-4rem)] flex-col justify-center">
        <div className="mx-auto w-full max-w-3xl">
          <p className="mb-6 text-sm text-muted-foreground">Varför vi bygger Rekryo</p>
          <div className="grid pt-[calc(2*var(--stack-step))] [--stack-step:12px] sm:[--stack-step:18px]">
            {BOOK.map((c, i) => (
              <div
                key={i}
                ref={el => { cards.current[i] = el }}
                style={{ zIndex: n - i }}
                className={`${CARD} origin-top [grid-area:1/1] will-change-transform`}
              >
                <Number i={i} />
                {body(c, true)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
