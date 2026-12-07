'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

// Dämpad textlänk med en bekräftelse i samma rad, så att återkallandet aldrig konkurrerar
// med radens huvudåtgärd.
export function WithdrawButton({ applicationId }: { applicationId: string }) {
  const [loading, setLoading] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function withdraw() {
    setLoading(true)
    const { error } = await supabase.from('applications').delete().eq('id', applicationId)
    if (error) {
      toast.error('Kunde inte dra tillbaka ansökan')
      setLoading(false)
      setConfirmed(false)
    } else {
      toast.success('Ansökan återkallad')
      router.refresh()
    }
  }

  const link = 'rounded text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50'

  if (!confirmed) {
    return (
      <button type="button" className={`${link} text-muted-foreground hover:text-foreground`} onClick={() => setConfirmed(true)}>
        Återkalla
      </button>
    )
  }

  return (
    <span className="flex items-center gap-3 text-sm" role="group" aria-label="Bekräfta återkallning">
      <span className="text-muted-foreground">Återkalla ansökan?</span>
      <button type="button" className={`${link} font-medium text-destructive`} onClick={withdraw} disabled={loading}>
        {loading ? 'Återkallar' : 'Ja, återkalla'}
      </button>
      <button type="button" className={`${link} text-muted-foreground hover:text-foreground`} onClick={() => setConfirmed(false)} disabled={loading}>
        Avbryt
      </button>
    </span>
  )
}
