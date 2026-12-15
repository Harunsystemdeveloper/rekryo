// "Varför vi bygger Rekryo" i kort form. Uppgifterna kommer från SCB:s registerstatistik så
// som Realtid återger den (9 september 2026). Inga egna exempel eller siffror.
export function WhySection() {
  return (
    <div className="max-w-3xl">
      <p className="mb-3 text-sm text-muted-foreground">Varför vi bygger Rekryo</p>
      <h2 className="text-3xl font-medium tracking-[-0.02em] sm:text-[2.125rem] sm:leading-[1.15]">
        Den som söker jobb och den som anställer missar ofta varandra
      </h2>
      <div className="mt-5 space-y-4 text-[1.075rem] leading-[1.65] text-body">
        <p>
          Andelen nyutexaminerade som får fäste på arbetsmarknaden har sjunkit sedan 2022, både
          från högskolan och yrkeshögskolan. Samtidigt säger arbetsgivare att de inte hittar rätt
          kompetens. Båda sidor letar, men hittar inte fram till varandra.
        </p>
        <p>
          Det finns tillräckligt med kompetens i Sverige. Det som saknas är ett bättre sätt att
          hitta den.{' '}
          <strong className="font-semibold text-foreground">Det är det vi bygger.</strong>
        </p>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">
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
    </div>
  )
}
