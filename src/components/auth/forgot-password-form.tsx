'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

const schema = z.object({ email: z.string().email('Ange en giltig e-postadress') })
type FormData = z.infer<typeof schema>

export function ForgotPasswordForm() {
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) {
      toast.error('Kunde inte skicka e-post', { description: error.message })
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Glömt lösenord?</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {sent ? 'Kolla din e-post för återställningslänk.' : 'Ange din e-post så skickar vi en återställningslänk.'}
      </p>

      {!sent ? (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">E-postadress</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="du@exempel.se" className="h-11" {...register('email')} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <Button type="submit" className="h-11 w-full" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Skicka återställningslänk
          </Button>
        </form>
      ) : (
        <p className="mt-8 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground" role="status">
          Om kontot finns skickar vi en länk inom några minuter.
        </p>
      )}

      <p className="mt-8 border-t border-border pt-6 text-sm">
        <Link href="/login" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Tillbaka till inloggning
        </Link>
      </p>
    </div>
  )
}
