'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

const schema = z.object({
  password: z.string().min(8, 'Lösenord måste vara minst 8 tecken'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Lösenorden matchar inte',
  path: ['confirmPassword'],
})
type FormData = z.infer<typeof schema>

export function ResetPasswordForm() {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password: data.password })
    if (error) {
      // Skyddet mot läckta lösenord i Supabase svarar med koden weak_password
      const description = error.code === 'weak_password'
        ? 'Lösenordet finns i kända dataläckor eller är för lätt att gissa. Välj ett annat lösenord.'
        : error.message
      toast.error('Kunde inte uppdatera lösenord', { description })
      setLoading(false)
      return
    }
    toast.success('Lösenordet uppdaterat!')
    router.push('/dashboard')
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Nytt lösenord</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">Välj ett nytt lösenord för ditt konto.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="password">Nytt lösenord</Label>
          <Input id="password" type="password" autoComplete="new-password" placeholder="Minst 8 tecken" className="h-11" {...register('password')} />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Bekräfta lösenord</Label>
          <Input id="confirmPassword" type="password" autoComplete="new-password" placeholder="••••••••" className="h-11" {...register('confirmPassword')} />
          {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
        </div>
        <Button type="submit" className="h-11 w-full" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Uppdatera lösenord
        </Button>
      </form>
    </div>
  )
}
