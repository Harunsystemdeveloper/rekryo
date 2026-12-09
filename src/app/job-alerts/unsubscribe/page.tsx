import Link from 'next/link'
import type { Metadata } from 'next'
import { Button } from '@/components/ui/button'
import { Navbar } from '@/components/navbar'

export const metadata: Metadata = { title: 'Avsluta jobbevakning', robots: { index: false } }

// Avregistrering från bevakningsmejlet. Kräver ett klick, så att mejlfilter som
// förhandsladdar länkar inte stänger av bevakningen av misstag.
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string; done?: string }> }) {
  const { token, done } = await searchParams

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-24">
        <div className="max-w-md">
          {done ? (
            <>
              <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Bevakningen är avslutad</h1>
              <p className="mt-3 leading-relaxed text-muted-foreground">Du får inga fler mejl från den här bevakningen. Du kan starta en ny i karriärcoachen när du vill.</p>
              <Link href="/" className="mt-8 inline-block rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Till startsidan</Link>
            </>
          ) : token ? (
            <>
              <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Avsluta jobbevakningen?</h1>
              <p className="mt-3 leading-relaxed text-muted-foreground">Du slutar få mejl med nya jobb från den här bevakningen. Dina preferenser och ditt konto påverkas inte.</p>
              <form method="post" action="/api/job-alerts/unsubscribe" className="mt-8">
                <input type="hidden" name="token" value={token} />
                <Button type="submit">Avsluta bevakningen</Button>
              </form>
            </>
          ) : (
            <>
              <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Länken fungerar inte</h1>
              <p className="mt-3 leading-relaxed text-muted-foreground">Logga in och ändra dina bevakningar under Jobbpreferenser.</p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
