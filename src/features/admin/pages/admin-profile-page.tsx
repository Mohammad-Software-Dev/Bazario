import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '@/features/account/schemas/change-password-schema'
import { AdminAvatar } from '@/features/admin/components/admin-avatar'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import {
  useAdminProfileQuery,
  useUpdateAdminPasswordMutation,
  useUpdateAdminProfileMutation,
} from '@/features/admin/hooks/use-admin-profile'
import type { AdminProfile } from '@/features/admin/types/admin.types'
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/api/api-error'

// Mirrors the 4 MB limit of the backend validation.
const MAX_LOGO_BYTES = 4 * 1024 * 1024

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(255),
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
  phone: z.string().trim().max(255),
})

type ProfileFormValues = z.infer<typeof profileSchema>

function ProfileForm({ profile }: { profile: AdminProfile }) {
  const { t } = useTranslation()
  const updateMutation = useUpdateAdminProfileMutation()
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [removeLogo, setRemoveLogo] = useState(false)
  const [logoError, setLogoError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: profile.name, email: profile.email, phone: profile.phone ?? '' },
  })

  // Frees the preview URL once it is replaced or the form unmounts.
  useEffect(() => {
    if (!logoPreview) {
      return
    }

    return () => URL.revokeObjectURL(logoPreview)
  }, [logoPreview])

  function selectLogo(file: File | null) {
    setLogoFile(file)
    setLogoPreview(file ? URL.createObjectURL(file) : null)
  }

  function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    event.target.value = ''
    setLogoError(null)

    if (!file) {
      return
    }

    if (!file.type.startsWith('image/')) {
      setLogoError(t('admin.profile.logoInvalidType'))
      return
    }

    if (file.size > MAX_LOGO_BYTES) {
      setLogoError(t('admin.profile.logoTooLarge'))
      return
    }

    selectLogo(file)
    setRemoveLogo(false)
  }

  function handleRemoveLogo() {
    selectLogo(null)
    setRemoveLogo(true)
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await updateMutation.mutateAsync({ ...values, logo: logoFile, removeLogo })
      reset({ name: saved.name, email: saved.email, phone: saved.phone ?? '' })
      selectLogo(null)
      setRemoveLogo(false)
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error)

      for (const field of ['name', 'email', 'phone'] as const) {
        const message = fieldErrors?.[field]?.[0]

        if (message) {
          setError(field, { type: 'server', message })
        }
      }

      if (fieldErrors?.logo?.[0]) {
        setLogoError(fieldErrors.logo[0])
      }
    }
  })

  const shownLogoUrl = logoPreview ?? (removeLogo ? null : profile.logo_url)
  const hasLogoChange = Boolean(logoFile) || removeLogo

  return (
    <Card className="rounded-2xl border-border/70 shadow-sm">
      <CardHeader>
        <CardTitle>{t('admin.profile.detailsTitle')}</CardTitle>
        <CardDescription>{t('admin.profile.detailsDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-5" onSubmit={onSubmit}>
          <div className="flex flex-wrap items-center gap-4">
            <AdminAvatar name={profile.name} logoUrl={shownLogoUrl} className="size-20 text-2xl" />
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline">
                  <label htmlFor="admin-logo" className="cursor-pointer">
                    {shownLogoUrl ? t('admin.profile.changeLogo') : t('admin.profile.uploadLogo')}
                  </label>
                </Button>
                {shownLogoUrl ? (
                  <Button type="button" size="sm" variant="ghost" onClick={handleRemoveLogo}>
                    {t('admin.profile.removeLogo')}
                  </Button>
                ) : null}
              </div>
              <input
                id="admin-logo"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleLogoChange}
              />
              <p className="text-xs text-muted-foreground">{t('admin.profile.logoHint')}</p>
              {logoError ? <p className="text-sm text-destructive">{logoError}</p> : null}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-profile-name">{t('common.name')}</Label>
            <Input id="admin-profile-name" autoComplete="name" {...register('name')} />
            {errors.name ? <p className="text-sm text-destructive">{errors.name.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-profile-email">{t('common.email')}</Label>
            <Input id="admin-profile-email" type="email" autoComplete="email" {...register('email')} />
            {errors.email ? <p className="text-sm text-destructive">{errors.email.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-profile-phone">{t('admin.upgradeRequests.phone')}</Label>
            <Input id="admin-profile-phone" type="tel" autoComplete="tel" {...register('phone')} />
            {errors.phone ? <p className="text-sm text-destructive">{errors.phone.message}</p> : null}
          </div>

          {updateMutation.isError && !getApiFieldErrors(updateMutation.error) ? (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(updateMutation.error, t('admin.profile.saveError'))}
            </p>
          ) : null}
          {updateMutation.isSuccess && !isDirty && !hasLogoChange ? (
            <p className="text-sm text-primary">{t('admin.profile.saved')}</p>
          ) : null}

          <Button type="submit" disabled={updateMutation.isPending || (!isDirty && !hasLogoChange)}>
            {updateMutation.isPending ? t('common.saving') : t('admin.profile.save')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function PasswordForm() {
  const { t } = useTranslation()
  const passwordMutation = useUpdateAdminPasswordMutation()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { old_password: '', password: '', password_confirmation: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await passwordMutation.mutateAsync({ old_password: values.old_password, password: values.password })
      reset()
    } catch {
      // The error is rendered from the mutation state below.
    }
  })

  return (
    <Card className="rounded-2xl border-border/70 shadow-sm">
      <CardHeader>
        <CardTitle>{t('password.title')}</CardTitle>
        <CardDescription>{t('password.formDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="admin-old-password">{t('password.current')}</Label>
            <Input
              id="admin-old-password"
              type="password"
              autoComplete="current-password"
              {...register('old_password')}
            />
            {errors.old_password ? (
              <p className="text-sm text-destructive">{errors.old_password.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-new-password">{t('password.new')}</Label>
            <Input id="admin-new-password" type="password" autoComplete="new-password" {...register('password')} />
            {errors.password ? <p className="text-sm text-destructive">{errors.password.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-confirm-password">{t('password.confirm')}</Label>
            <Input
              id="admin-confirm-password"
              type="password"
              autoComplete="new-password"
              {...register('password_confirmation')}
            />
            {errors.password_confirmation ? (
              <p className="text-sm text-destructive">{errors.password_confirmation.message}</p>
            ) : null}
          </div>

          {passwordMutation.isError ? (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(passwordMutation.error, t('password.updateError'))}
            </p>
          ) : null}
          {passwordMutation.isSuccess ? <p className="text-sm text-primary">{t('password.updated')}</p> : null}

          <Button type="submit" disabled={passwordMutation.isPending}>
            {passwordMutation.isPending ? t('common.saving') : t('password.save')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export function AdminProfilePage() {
  const { t } = useTranslation()
  const profileQuery = useAdminProfileQuery()

  return (
    <div>
      <AdminPageHeader title={t('admin.profile.title')} description={t('admin.profile.description')} />

      <AdminQueryState isLoading={profileQuery.isLoading} error={profileQuery.error} isEmpty={false} emptyText="" />

      {profileQuery.data ? (
        <div className="grid max-w-5xl gap-6 lg:grid-cols-2 lg:items-start">
          <ProfileForm profile={profileQuery.data} />
          <PasswordForm />
        </div>
      ) : null}
    </div>
  )
}
