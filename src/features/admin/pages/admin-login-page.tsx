import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAdminLoginMutation } from '@/features/admin/hooks/use-admin-auth'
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
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await loginMutation.mutateAsync(values)
      navigate(basePath, { replace: true })
    } catch {
      // The error is rendered from the mutation state below.
    }
  })

  // Only a session of this area skips the form; the other staff role signs
  // in again here.
  if (session?.roles.includes(role)) {
    return <Navigate replace to={basePath} />
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{t(`admin.login.${area}Title`)}</CardTitle>
          <CardDescription>{t(`admin.login.${area}Description`)}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={onSubmit}>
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
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
