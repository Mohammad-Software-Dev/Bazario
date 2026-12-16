import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { useAdminSettingsQuery, useUpdateAdminSettingsMutation } from '@/features/admin/hooks/use-admin-settings'
import type { PlatformSettings } from '@/features/admin/types/admin.types'
import { getApiErrorMessage } from '@/lib/api/api-error'

const priceField = z.number({ error: 'Enter a number.' }).min(0).max(999999.99)

// Mirrors the validation rules of PlatformSettingsController::update.
const platformSettingsSchema = z.object({
  platform_fee_percent: z.number({ error: 'Enter a number.' }).min(0).max(100),
  announcement_price_per_day: priceField,
  ad_price_per_day_golden_ad: priceField,
  ad_price_per_day_silver_ad: priceField,
  ad_price_per_day_normal_ad: priceField,
})

const fields: Array<{ name: keyof PlatformSettings; labelKey: string; step: string }> = [
  { name: 'platform_fee_percent', labelKey: 'admin.settings.platformFee', step: '0.1' },
  { name: 'announcement_price_per_day', labelKey: 'admin.settings.announcementPrice', step: '0.01' },
  { name: 'ad_price_per_day_golden_ad', labelKey: 'admin.settings.goldPrice', step: '0.01' },
  { name: 'ad_price_per_day_silver_ad', labelKey: 'admin.settings.silverPrice', step: '0.01' },
  { name: 'ad_price_per_day_normal_ad', labelKey: 'admin.settings.normalPrice', step: '0.01' },
]

export function AdminSettingsPage() {
  const { t } = useTranslation()
  const settingsQuery = useAdminSettingsQuery()
  const updateMutation = useUpdateAdminSettingsMutation()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<PlatformSettings>({
    resolver: zodResolver(platformSettingsSchema),
  })

  useEffect(() => {
    if (settingsQuery.data) {
      reset(settingsQuery.data)
    }
  }, [reset, settingsQuery.data])

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await updateMutation.mutateAsync(values)
      reset({
        platform_fee_percent: saved.platform_fee_percent,
        announcement_price_per_day: saved.announcement_price_per_day,
        ad_price_per_day_golden_ad: saved.ad_price_per_day_golden_ad,
        ad_price_per_day_silver_ad: saved.ad_price_per_day_silver_ad,
        ad_price_per_day_normal_ad: saved.ad_price_per_day_normal_ad,
      })
    } catch {
      // The error is rendered from the mutation state below.
    }
  })

  return (
    <div>
      <AdminPageHeader title={t('admin.settings.title')} description={t('admin.settings.description')} />

      <AdminQueryState
        isLoading={settingsQuery.isLoading}
        error={settingsQuery.error}
        isEmpty={false}
        emptyText=""
      />

      {settingsQuery.data ? (
        <Card className="max-w-xl rounded-2xl border-border/70 shadow-sm">
          <CardContent className="p-5">
            <form className="space-y-4" onSubmit={onSubmit}>
              {fields.map((field) => (
                <div key={field.name} className="space-y-2">
                  <Label htmlFor={`setting-${field.name}`}>{t(field.labelKey)}</Label>
                  <Input
                    id={`setting-${field.name}`}
                    type="number"
                    inputMode="decimal"
                    step={field.step}
                    min={0}
                    {...register(field.name, { valueAsNumber: true })}
                  />
                  {errors[field.name] ? (
                    <p className="text-sm text-destructive">{errors[field.name]?.message}</p>
                  ) : null}
                </div>
              ))}

              {updateMutation.isError ? (
                <p className="text-sm text-destructive">
                  {getApiErrorMessage(updateMutation.error, t('admin.settings.saveError'))}
                </p>
              ) : null}
              {updateMutation.isSuccess && !isDirty ? (
                <p className="text-sm text-primary">{t('admin.settings.saved')}</p>
              ) : null}

              <Button type="submit" disabled={updateMutation.isPending || !isDirty}>
                {updateMutation.isPending ? t('common.saving') : t('admin.settings.save')}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
