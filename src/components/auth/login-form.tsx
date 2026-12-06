'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Link from 'next/link'
import { Loader2, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

const schema = z.object({
  email: z.string().email('Ange en giltig e-postadress'),
  password: z.string().min(6, 'Lösenord måste vara minst 6 tecken'),
})
type FormData = z.infer<typeof schema>

export function LoginForm({ verificationFailed = false }: { verificationFailed?: boolean }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email: data.email, password: data.password })

    if (error?.code === 'email_not_confirmed') {
      toast.error('E-postadressen är inte bekräftad', { description: 'Klicka på länken i mejlet vi skickade när du registrerade dig.' })
      setLoading(false)
      return
    }

    if (error) {
      toast.error('Inloggning misslyckades', { description: 'Fel e-post eller lösenord.' })
      setLoading(false)
      return
    }
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="w-full max-w-sm animate-in fade-in duration-200">
      <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Logga in</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">Logga in på ditt Rekryo-konto</p>

      {verificationFailed && (
        <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          Bekräftelselänken är ogiltig eller har gått ut. Registrera dig igen för att få en ny länk.
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">E-postadress</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="du@exempel.se"
            className="h-11"
            {...register('email')}
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Lösenord</Label>
            <Link href="/forgot-password" className="rounded text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
              Glömt lösenord?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              className="h-11 pr-11"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2"
              aria-label={showPassword ? 'Dölj lösenord' : 'Visa lösenord'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>

        <Button type="submit" disabled={loading} className="h-11 w-full">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Logga in
        </Button>
      </form>

      <p className="mt-4 text-xs text-muted-foreground">Uppgifterna lagras i EU</p>

      <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
        Inget konto?{' '}
        <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
          Registrera dig
        </Link>
      </p>
    </div>
  )
}
