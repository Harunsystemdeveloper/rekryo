import type { ReactNode } from 'react'

// Gemensam rubrik för landningssidans sektioner. Vänsterställd som standard, som i en
// vanlig text, och utan etikett ovanför om inte sektionen verkligen behöver en.
export function SectionHeader({
  eyebrow,
  title,
  description,
  align = 'left',
}: {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  align?: 'center' | 'left'
}) {
  const centered = align === 'center'
  return (
    <div className={`mb-10 lg:mb-12 ${centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}`}>
      {eyebrow && <p className="mb-3 text-sm text-muted-foreground">{eyebrow}</p>}
      <h2 className="text-balance text-3xl font-medium leading-[1.15] tracking-[-0.02em] sm:text-[2.125rem]">{title}</h2>
      {description && (
        <p className={`mt-4 max-w-xl text-pretty text-base leading-[1.7] text-muted-foreground ${centered ? 'mx-auto' : ''}`}>
          {description}
        </p>
      )}
    </div>
  )
}
