import { SectionHeader } from '@/components/landing/section-header'
import { ScrollReveal } from '@/components/scroll-reveal'
import { AuditLogMockup } from '@/components/landing/audit-log-mockup'

// Varje punkt motsvarar något som faktiskt finns i koden, inte en ambition:
// delpoäng och motivering (match_breakdown), loggad överstyrning (override-score),
// beslutsloggen (ai_decision_logs), namn utanför AI-prompten, frivillig fairness-
// uppföljning och export/radering av data (gdpr-routerna).
const pillars = [
  {
    title: 'Förklarad bedömning',
    text: 'Varje poäng delas upp i kompetens, erfarenhet, utbildning och mjuka kompetenser, med en motivering till varje del.',
    tag: 'AI-förordningen · transparens',
  },
  {
    title: 'Människan beslutar',
    text: 'AI:n föreslår en rangordning, men rekryteraren fattar beslutet. Ett ändrat poäng kräver en motivering och loggas.',
    tag: 'AI-förordningen art. 14',
  },
  {
    title: 'Varje AI-beslut loggas',
    text: 'Matchningar, CV-analyser och överstyrningar sparas i en granskningslogg som inte går att ändra i efterhand.',
    tag: 'AI-förordningen art. 12',
  },
  {
    title: 'Namn skickas inte till AI:n vid matchning',
    text: 'Vid matchning får modellen kompetenser och erfarenhet, aldrig namnet. Det minskar risken att namnet, och det som kan utläsas av det, påverkar poängen.',
    tag: 'Biashantering',
  },
  {
    title: 'Uppföljning av rättvisa',
    text: 'Rekryterare kan se om poängen skiljer sig systematiskt mellan grupper, baserat på frivilliga och anonymiserade uppgifter.',
    tag: 'Fairness',
  },
  {
    title: 'Din data, ditt val',
    text: 'Exportera allt vi har om dig, inklusive AI-besluten, eller radera kontot helt. Talangpoolen kräver ditt samtycke.',
    tag: 'GDPR art. 7, 15 och 17',
  },
]

export function TrustSection() {
  return (
    <section id="fortroende" className="scroll-mt-20 px-6 py-8 lg:py-10">
      <div className="mx-auto max-w-6xl 2xl:max-w-7xl">
        <SectionHeader
          eyebrow="AI-förordningen och GDPR"
          title="Du ska kunna se hur poängen kom till"
          description="AI i rekrytering räknas som högrisk enligt EU:s AI-förordning, och det med rätta. Därför har vi byggt in förklaringar, mänsklig kontroll och spårbarhet från första början."
        />

        <ScrollReveal className="mb-6">
          <AuditLogMockup />
        </ScrollReveal>

        {/* En luftig lista i stället för sex likadana kort */}
        <ul className="grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
          {pillars.map((p, i) => (
            <li key={p.title} className="border-t border-border py-6">
              <ScrollReveal delay={(i % 3) * 60}>
                <h3 className="mb-2 text-base font-semibold">
                  {p.title}
                </h3>
                <p className="text-[15px] leading-[1.65] text-body">{p.text}</p>
                <p className="mt-3 font-mono text-xs text-muted-foreground">{p.tag}</p>
              </ScrollReveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
