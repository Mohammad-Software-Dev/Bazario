import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { PaginationControls } from '@/components/shared/pagination-controls'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { FilterTabs } from '@/features/admin/components/admin-filters'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { ReviewActions } from '@/features/admin/components/review-actions'
import { useAdminPendingAdsQuery, useReviewAdMutation } from '@/features/admin/hooks/use-admin-ads'
import { useActiveAdsQuery, useEndAdMutation } from '@/features/admin/hooks/use-admin-operations'
import { parsePageParam } from '@/features/admin/lib/parse-page-param'
import type { Ad } from '@/features/ads/types/ad.types'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { resolveMediaUrl } from '@/lib/api/asset-url'
import { formatDateTime, formatMoney } from '@/lib/i18n/format'

// The advertised target is a product, service, seller, or provider, and
// each names itself with a different field.
function describeAdTarget(target: Ad['adable']) {
  if (!target) {
    return null
  }

  const record = target as unknown as Record<string, unknown>
  const label = record.name ?? record.title ?? record.store_name

  return typeof label === 'string' ? label : null
}

function PendingAdCard({ ad }: { ad: Ad }) {
  const { t, i18n } = useTranslation()
  const reviewMutation = useReviewAdMutation()
  const imageUrl = resolveMediaUrl(ad.images[0]?.image_url)
  const price = ad.price === null ? null : Number(ad.price)
  const targetLabel = describeAdTarget(ad.adable)

  return (
    <Card className="rounded-2xl border-border/70 shadow-sm">
      <CardContent className="flex flex-col gap-4 p-4 md:flex-row md:items-start">
        <div className="h-24 w-full shrink-0 overflow-hidden rounded-2xl bg-muted md:w-40">
          {imageUrl ? (
            <img src={imageUrl} alt={ad.title} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              {t('common.noImage')}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-foreground">{ad.title}</h3>
            {ad.position ? (
              <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
                {ad.position.label || ad.position.name}
              </span>
            ) : null}
          </div>
          {ad.subtitle ? <p className="text-sm text-muted-foreground">{ad.subtitle}</p> : null}

          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
            {targetLabel ? <span>{t('admin.ads.target', { name: targetLabel })}</span> : null}
            {price !== null && Number.isFinite(price) ? (
              <span>{formatMoney(price, ad.currency_iso ?? 'EUR', i18n.language)}</span>
            ) : null}
            {ad.duration_days ? <span>{t('admin.ads.duration', { count: ad.duration_days })}</span> : null}
            <span>
              {t('admin.submittedOn')} {formatDateTime(ad.created_at, { dateStyle: 'medium' })}
            </span>
          </div>

          <ReviewActions
            canApprove={Boolean(ad.paid_at)}
            rejectDescription={t('admin.ads.rejectDescription')}
            onDecision={(decision) => reviewMutation.mutateAsync({ id: ad.id, decision })}
          />
        </div>
      </CardContent>
    </Card>
  )
}

function RunningAds() {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const [adToEnd, setAdToEnd] = useState<Ad | null>(null)
  const adsQuery = useActiveAdsQuery(page)
  const endMutation = useEndAdMutation()
  const ads = adsQuery.data?.data ?? []

  async function handleEnd() {
    if (!adToEnd) return

    try {
      await endMutation.mutateAsync(adToEnd.id)
      setAdToEnd(null)
    } catch {
      // The error is rendered inside the dialog.
    }
  }

  return (
    <>
      <AdminQueryState
        isLoading={adsQuery.isLoading}
        error={adsQuery.error}
        isEmpty={ads.length === 0}
        emptyText={t('admin.ads.noRunning')}
      />

      {ads.length ? (
        <div className="space-y-3">
          {ads.map((ad) => {
            const targetLabel = describeAdTarget(ad.adable)

            return (
              <Card key={ad.id} className="rounded-2xl border-border/70 shadow-sm">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate font-semibold text-foreground">{ad.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {[ad.position?.label || ad.position?.name, targetLabel ? t('admin.ads.target', { name: targetLabel }) : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {ad.expires_at
                        ? t('admin.ads.runsUntil', { date: formatDateTime(ad.expires_at, { dateStyle: 'medium' }) })
                        : t('admin.ads.noEndDate')}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    onClick={() => {
                      endMutation.reset()
                      setAdToEnd(ad)
                    }}
                  >
                    {t('admin.ads.end')}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
          <PaginationControls
            currentPage={adsQuery.data?.current_page ?? 1}
            lastPage={adsQuery.data?.last_page ?? 1}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={adToEnd !== null}
        onOpenChange={(open) => {
          if (!open) setAdToEnd(null)
        }}
        title={t('admin.ads.endTitle')}
        description={
          endMutation.isError
            ? getApiErrorMessage(endMutation.error, t('admin.review.error'))
            : t('admin.ads.endDescription', { name: adToEnd?.title ?? '' })
        }
        confirmLabel={t('admin.ads.end')}
        onConfirm={handleEnd}
        isPending={endMutation.isPending}
        variant="destructive"
      />
    </>
  )
}

function PendingAds() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePageParam(searchParams.get('page'))
  const adsQuery = useAdminPendingAdsQuery(page)
  const ads = adsQuery.data?.data ?? []

  return (
    <>
      <AdminQueryState
        isLoading={adsQuery.isLoading}
        error={adsQuery.error}
        isEmpty={ads.length === 0}
        emptyText={t('admin.ads.empty')}
      />

      {ads.length ? (
        <div className="space-y-4">
          {ads.map((ad) => (
            <PendingAdCard key={ad.id} ad={ad} />
          ))}
          <PaginationControls
            currentPage={adsQuery.data?.current_page ?? 1}
            lastPage={adsQuery.data?.last_page ?? 1}
            onPageChange={(nextPage) => setSearchParams(nextPage > 1 ? { page: String(nextPage) } : {})}
          />
        </div>
      ) : null}
    </>
  )
}

export function AdminAdsPage() {
  const { t } = useTranslation()
  const [view, setView] = useState<'pending' | 'running'>('pending')

  return (
    <div>
      <AdminPageHeader title={t('admin.ads.title')} description={t('admin.ads.description')} />

      <div className="mb-6">
        <FilterTabs
          value={view}
          onChange={setView}
          options={[
            { value: 'pending', label: t('admin.ads.pendingTab') },
            { value: 'running', label: t('admin.ads.runningTab') },
          ]}
        />
      </div>

      {view === 'pending' ? <PendingAds /> : <RunningAds />}
    </div>
  )
}
