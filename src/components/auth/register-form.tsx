'use client'

import { useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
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
  // Villkoren kräver 16 år (GDPR art. 8: i Sverige kan den som fyllt 13 samtycka själv,
  // men tjänsten gäller anställning och riktar sig inte till yngre)
  accept: z.boolean().refine(v => v, 'Du behöver bekräfta för att skapa ett konto'),
})
type FormData = z.infer<typeof schema>

export function RegisterForm({ defaultUserType = 'job_seeker' }: { defaultUserType?: UserType }) {
  const router = useRouter()
  const pathname = usePathname()
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [userType, setUserType] = useState<UserType>(defaultUserType)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { accept: false },
  })

  const isRecruiter = userType === 'recruiter'

  // Rollen speglas i adressen, så att vänsterpanelen följer valet och valet finns kvar
  // om sidan laddas om.
  function chooseUserType(type: UserType) {
    setUserType(type)
    router.replace(type === 'recruiter' ? `${pathname}?roll=rekryterare` : pathname, { scroll: false })
  }

  async function onSubmit(data: FormData) {
    setLoading(true)
    const res = await fetch('/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: data.email, password: data.password, user_type: userType, accept_terms: data.accept }),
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
          {isRecruiter
            ? 'När kontot är aktiverat fyller du i uppgifter om dig och företaget. Sedan kan du lägga upp din första annons.'
            : 'Klicka på länken för att aktivera ditt konto.'}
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
      <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">
        {isRecruiter ? 'Skapa konto för rekryterare' : 'Skapa konto'}
      </h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {isRecruiter ? 'Gratis under betan, inget kort behövs' : 'Kom igång med Rekryo, gratis under betan'}
      </p>

      {/* Roll: radiogrupp, det valda markeras med kant i primärfärgen och en svag ytton */}
      <div className="mt-8 space-y-2">
        <p id="user-type-label" className="text-sm font-medium">Konto för</p>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="user-type-label">
          {[
            { type: 'job_seeker' as UserType, label: 'Jobbsökare', sub: 'Ladda upp CV och se hur du matchar' },
            { type: 'recruiter' as UserType, label: 'Rekryterare', sub: 'Lägg upp tjänster och se rankade kandidater' },
          ].map(({ type, label, sub }) => {
            const active = userType === type
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                onClick={() => chooseUserType(type)}
                onKeyDown={(e) => {
                  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                    e.preventDefault()
                    const next: UserType = type === 'job_seeker' ? 'recruiter' : 'job_seeker'
                    chooseUserType(next)
                    const sibling = e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-type="${next}"]`)
                    sibling?.focus()
                  }
                }}
                data-type={type}
                className={`rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  active ? 'border-primary bg-primary/5' : 'border-border hover:border-foreground/25'
                }`}
              >
                <span className="block text-sm font-medium">{label}</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{sub}</span>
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
              aria-describedby="password-hint"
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
          {errors.password
            ? <p id="password-hint" className="text-xs text-destructive">{errors.password.message}</p>
            : <p id="password-hint" className="text-xs text-muted-foreground">Minst 8 tecken</p>}
        </div>

        <div className="space-y-2">
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-primary"
              aria-describedby={errors.accept ? 'accept-error' : undefined}
              {...register('accept')}
            />
            <span className="text-muted-foreground">
              Jag är minst 16 år och godkänner{' '}
              <Link href="/terms" className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">användarvillkoren</Link>.
              Jag har läst{' '}
              <Link href="/privacy" className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">integritetspolicyn</Link>, som
              beskriver hur mina uppgifter och AI används.
            </span>
          </label>
          {errors.accept && <p id="accept-error" className="text-xs text-destructive">{errors.accept.message}</p>}
        </div>

        <Button type="submit" disabled={loading} className="h-11 w-full">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Skapa konto
        </Button>
      </form>

      <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
        Har du redan ett konto?{' '}
        <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
          Logga in
        </Link>
      </p>
    </div>
  )
}
