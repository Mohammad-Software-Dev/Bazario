import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type FormEvent } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAdminLoginMutation, useVerifyStaffLoginMutation } from '@/features/admin/hooks/use-admin-auth'
import { useAdminSessionStore } from '@/features/admin/lib/admin-session'
import { staffAreas, type StaffArea } from '@/features/admin/lib/staff-area'
import { loginSchema, type LoginSchema } from '@/features/auth/schemas/login-schema'
import { getApiErrorMessage } from '@/lib/api/api-error'

export function AdminLoginPage({ area }: { area: StaffArea }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { basePath, role } = staffAreas[area]
  const session = useAdminSessionStore((state) => state.session)
  const loginMutation = useAdminLoginMutation(area)
  const verifyMutation = useVerifyStaffLoginMutation()
  // Set once the password was accepted and the emailed code is needed.
  const [challenge, setChallenge] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  async function signIn(values: LoginSchema) {
    try {
      const nextChallenge = await loginMutation.mutateAsync(values)

      if (nextChallenge) {
        setChallenge(nextChallenge)
        setCode('')
        verifyMutation.reset()
        return
      }

      navigate(basePath, { replace: true })
    } catch {
      // The error is rendered from the mutation state below.
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!challenge) return

    try {
      await verifyMutation.mutateAsync({ challenge, code })
      navigate(basePath, { replace: true })
    } catch {
      // The error is rendered from the mutation state below.
    }
  }

  // Only a session of this area skips the form; the other staff role signs
  // in again here.
  if (session?.roles.includes(role)) {
    return <Navigate replace to={basePath} />
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{challenge ? t('admin.login.codeTitle') : t(`admin.login.${area}Title`)}</CardTitle>
          <CardDescription>
            {challenge
              ? t('admin.login.codeDescription', { email: getValues('email') })
              : t(`admin.login.${area}Description`)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {challenge ? (
            <form className="space-y-4" onSubmit={handleVerify}>
              <div className="space-y-2">
                <Label htmlFor="admin-code">{t('admin.login.codeLabel')}</Label>
                <Input
                  id="admin-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                  autoFocus
                />
              </div>

              {verifyMutation.isError ? (
                <p className="text-sm text-destructive">
                  {getApiErrorMessage(verifyMutation.error, t('admin.login.codeError'))}
                </p>
              ) : null}

              <Button className="w-full" type="submit" disabled={verifyMutation.isPending || code.length !== 6}>
                {verifyMutation.isPending ? t('auth.signingIn') : t('admin.login.verify')}
              </Button>

              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <button
                  type="button"
                  className="cursor-pointer font-medium text-foreground underline underline-offset-4 hover:text-primary"
                  onClick={() => signIn(getValues())}
                  disabled={loginMutation.isPending}
                >
                  {t('admin.login.resend')}
                </button>
                <button
                  type="button"
                  className="cursor-pointer text-muted-foreground underline underline-offset-4 hover:text-foreground"
                  onClick={() => setChallenge(null)}
                >
                  {t('admin.login.back')}
                </button>
              </div>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={handleSubmit(signIn)}>
              <div className="space-y-2">
                <Label htmlFor="admin-email">{t('common.email')}</Label>
                <Input id="admin-email" type="email" autoComplete="email" {...register('email')} />
                {errors.email ? <p className="text-sm text-destructive">{errors.email.message}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-password">{t('auth.password')}</Label>
                <Input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  {...register('password')}
                />
                {errors.password ? <p className="text-sm text-destructive">{errors.password.message}</p> : null}
              </div>

              {loginMutation.isError ? (
                <p className="text-sm text-destructive">
                  {getApiErrorMessage(loginMutation.error, t('auth.unableLogin'))}
                </p>
              ) : null}

              <Button className="w-full" type="submit" disabled={loginMutation.isPending}>
                {loginMutation.isPending ? t('auth.signingIn') : t('auth.signIn')}
              </Button>

              <Link
                to="/forgot-password"
                className="block text-sm font-medium text-foreground underline underline-offset-4 hover:text-primary"
              >
                {t('auth.forgotPasswordLink')}
              </Link>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
