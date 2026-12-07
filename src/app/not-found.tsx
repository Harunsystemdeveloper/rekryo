import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Navbar } from '@/components/navbar'
import { Footer } from '@/components/footer'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-6 py-24">
        <div className="max-w-md">
          <p className="text-sm tabular-nums text-muted-foreground">404</p>
          <h1 className="mt-2 text-[2rem] font-medium leading-tight tracking-[-0.02em]">Sidan finns inte</h1>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Adressen kan vara felstavad, eller så har sidan flyttats eller tagits bort.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Button asChild>
              <Link href="/">Till startsidan</Link>
            </Button>
            <Link href="/about" className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2">
              Om Rekryo
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
