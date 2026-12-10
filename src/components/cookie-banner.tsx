'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

const COOKIE_KEY = 'mc_cookie_consent'

// Rekryo använder bara nödvändiga cookies, som inte kräver samtycke. Meddelandet informerar
// därför bara, med en knapp för att stänga det. Knapparna Acceptera och Avvisa gav sken av
// ett val som inte ändrade något.
export function CookieBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!localStorage.getItem(COOKIE_KEY)) {
      // Kort fördröjning så att meddelandet inte blinkar till vid första renderingen
      const t = setTimeout(() => setVisible(true), 800)
      return () => clearTimeout(t)
    }
  }, [])

  function dismiss() {
    localStorage.setItem(COOKIE_KEY, 'seen')
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 sm:p-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className="mx-auto flex max-w-3xl flex-col items-start gap-4 rounded-xl border border-border bg-popover p-5 shadow-lg sm:flex-row sm:items-center">
        <div className="flex-1">
          <p className="text-sm font-medium">Bara nödvändiga cookies</p>
          <p className="text-sm text-muted-foreground mt-0.5">
            Vi använder bara cookies som behövs för inloggningen, ingen spårning eller reklam. Läs mer i vår{' '}
            <Link href="/cookies" className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">cookiepolicy</Link>.
          </p>
        </div>
        <Button size="sm" onClick={dismiss} className="w-full flex-shrink-0 sm:w-auto">
          OK
        </Button>
      </div>
    </div>
  )
}
