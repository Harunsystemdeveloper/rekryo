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
import type { UserType } from '@/types/database'

const schema = z.object({
  email: z.string().email('Ange en giltig e-postadress'),
  password: z.string().min(8, 'Lösenord måste vara minst 8 tecken'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Lösenorden matchar inte',
  path: ['confirmPassword'],
})
type FormData = z.infer<typeof schema>

export function RegisterForm({ defaultUserType = 'job_seeker' }: { defaultUserType?: UserType }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [userType, setUserType] = useState<UserType>(defaultUserType)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setLoading(true)
    const res = await fetch('/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: data.email, password: data.password, user_type: userType }),
    })
    const result = await res.json()
    if (!res.ok) {
      toast.error('Registrering misslyckades', { description: result.error })
      setLoading(false)
      return
    }
    // Utan e-postverifiering (SKIP_EMAIL_VERIFICATION) är kontot redan bekräftat
    if (result.verificationRequired === false) {
      const { error: loginError } = await createClient().auth.signInWithPassword({ email: data.email, password: data.password })
      if (loginError) {
        toast.error('Inloggning misslyckades', { description: loginError.message })
        setLoading(false)
        return
      }
      router.push('/onboarding')
      router.refresh()
      return
    }
    // Kontot måste bekräftas via länken i mejlet innan det går att logga in
    setSentTo(data.email)
    setLoading(false)
  }

  if (sentTo) {
    return (
      <div className="w-full max-w-sm" role="status">
        <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Kolla din inkorg</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Vi har skickat en bekräftelselänk till <span className="font-medium text-foreground">{sentTo}</span>.
          Klicka på länken för att aktivera ditt konto.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">Hittar du inte mejlet? Titta i skräpposten.</p>
        <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
          Redan bekräftat?{' '}
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Logga in
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Skapa konto</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">Kom igång med Rekryo — helt gratis</p>

      {/* Roll: två lugna alternativ, det valda markeras med kant i primärfärgen */}
      <div className="mt-8 space-y-2">
        <p id="user-type-label" className="text-sm font-medium">Jag är...</p>
        <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="user-type-label">
          {[
            { type: 'job_seeker' as UserType, label: 'Jobbsökare', sub: 'Hittar mitt drömjobb' },
            { type: 'recruiter' as UserType, label: 'Rekryterare', sub: 'Hittar rätt kandidater' },
          ].map(({ type, label, sub }) => {
            const active = userType === type
            return (
              <button
                key={type}
                type="button"
                aria-pressed={active}
                onClick={() => setUserType(type)}
                className={`rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  active ? 'border-primary bg-card' : 'border-border hover:border-foreground/25'
                }`}
              >
                <span className="block text-sm font-medium">{label}</span>
                <span className="block text-xs text-muted-foreground">{sub}</span>
              </button>
            )
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">E-postadress</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="du@exempel.se" className="h-11" {...register('email')} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Lösenord</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Minst 8 tecken"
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

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Bekräfta lösenord</Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="••••••••"
              className="h-11 pr-11"
              {...register('confirmPassword')}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2"
              aria-label={showConfirm ? 'Dölj lösenord' : 'Visa lösenord'}
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Genom att registrera dig godkänner du våra{' '}
          <Link href="/terms" className="text-foreground underline underline-offset-4">användarvillkor</Link>
          {' '}och{' '}
          <Link href="/privacy" className="text-foreground underline underline-offset-4">integritetspolicy</Link>.
        </p>

        <Button type="submit" disabled={loading} className="h-11 w-full">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Skapa konto gratis
        </Button>
      </form>

      <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
        Redan konto?{' '}
        <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
          Logga in
        </Link>
      </p>
    </div>
  )
}
