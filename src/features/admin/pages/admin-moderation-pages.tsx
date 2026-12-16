import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PaginationControls } from '@/components/shared/pagination-controls'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { FilterTabs, StatusPill } from '@/features/admin/components/admin-filters'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { ReasonDialog } from '@/features/admin/components/reason-dialog'
import {
  useAdminReportsQuery,
  useAdminReviewsQuery,
  useCatalogVisibilityMutation,
  useResolveReportMutation,
  useReviewVisibilityMutation,
  useSuspendUserMutation,
} from '@/features/admin/hooks/use-admin-operations'
import { useStaffArea } from '@/features/admin/lib/staff-area'
import type { AdminReport, AdminReview, ModerationTarget, ReportStatus } from '@/features/admin/types/admin.types'
import { RatingStars } from '@/features/engagement/components/rating-stars'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { formatDateTime } from '@/lib/i18n/format'

function TargetLine({ target }: { target: ModerationTarget | null }) {
  const { t } = useTranslation()

  if (!target) {
    return <span className="text-muted-foreground">{t('admin.moderation.targetGone')}</span>
  }

  const publicHref =
    target.type === 'product' ? `/products/${target.id}` : target.type === 'service' ? `/services/${target.id}` : null
  const restricted = target.state === 'hidden' || target.state === 'suspended'

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground">{t(`admin.moderation.targetTypes.${target.type ?? 'user'}`)}:</span>
      {publicHref ? (
        <a href={publicHref} target="_blank" rel="noreferrer" className="font-medium text-foreground underline underline-offset-4">
          {target.title}
        </a>
      ) : (
        <span className="font-medium text-foreground">
          {target.title}
          {target.subtitle ? ` · ${target.subtitle}` : ''}
        </span>
      )}
      <StatusPill tone={restricted ? 'danger' : 'success'}>{t(`admin.moderation.states.${target.state}`)}</StatusPill>
    </span>
  )
}

export function AdminReviewsPage() {
  const { t } = useTranslation()
  const [visibility, setVisibility] = useState<'visible' | 'hidden' | ''>('')
  const [page, setPage] = useState(1)
  const [reviewToHide, setReviewToHide] = useState<AdminReview | null>(null)
  const reviewsQuery = useAdminReviewsQuery({ visibility, page })
  const visibilityMutation = useReviewVisibilityMutation()
  const reviews = reviewsQuery.data?.data ?? []

  return (
    <div>
      <AdminPageHeader title={t('admin.moderation.reviewsTitle')} description={t('admin.moderation.reviewsDescription')} />

      <div className="mb-6">
        <FilterTabs
          value={visibility}
          onChange={(next) => {
            setVisibility(next)
            setPage(1)
          }}
          options={[
            { value: '', label: t('common.all') },
            { value: 'visible', label: t('admin.catalog.visible') },
            { value: 'hidden', label: t('admin.catalog.hidden') },
          ]}
        />
      </div>

      <AdminQueryState
        isLoading={reviewsQuery.isLoading}
        error={reviewsQuery.error}
        isEmpty={reviews.length === 0}
        emptyText={t('admin.moderation.noReviews')}
      />

      {reviews.length ? (
        <div className={reviewsQuery.isPlaceholderData ? 'space-y-3 opacity-60' : 'space-y-3'}>
          {reviews.map((review) => (
            <Card key={review.id} className="rounded-2xl border-border/70 shadow-sm">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1 space-y-1 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <RatingStars value={review.rating} />
                    <span className="font-medium text-foreground">{review.author?.name ?? '–'}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(review.created_at, { dateStyle: 'medium' })}
                    </span>
                    {review.hidden_at ? <StatusPill tone="danger">{t('admin.catalog.hidden')}</StatusPill> : null}
                  </div>
                  <TargetLine target={review.item} />
                  {review.comment ? <p className="whitespace-pre-wrap text-muted-foreground">{review.comment}</p> : null}
                  {review.hidden_reason ? (
                    <p className="text-xs text-destructive">{t('admin.catalog.hiddenReason', { reason: review.hidden_reason })}</p>
                  ) : null}
                </div>
                {review.hidden_at ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => visibilityMutation.mutate({ reviewId: review.id, hide: false })}
                    disabled={visibilityMutation.isPending}
                  >
                    {t('admin.catalog.unhide')}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    onClick={() => {
                      visibilityMutation.reset()
                      setReviewToHide(review)
                    }}
                  >
                    {t('admin.catalog.hide')}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
          <PaginationControls
            currentPage={reviewsQuery.data?.current_page ?? 1}
            lastPage={reviewsQuery.data?.last_page ?? 1}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <ReasonDialog
        open={reviewToHide !== null}
        onOpenChange={(open) => {
          if (!open) setReviewToHide(null)
        }}
        title={t('admin.moderation.hideReviewTitle')}
        description={t('admin.moderation.hideReviewDescription')}
        confirmLabel={t('admin.catalog.hide')}
        onConfirm={async (reason) => {
          if (!reviewToHide) return

          try {
            await visibilityMutation.mutateAsync({ reviewId: reviewToHide.id, hide: true, reason })
            setReviewToHide(null)
          } catch {
            // The error is rendered inside the dialog.
          }
        }}
        isPending={visibilityMutation.isPending}
        errorMessage={visibilityMutation.isError ? getApiErrorMessage(visibilityMutation.error, t('admin.review.error')) : null}
      />
    </div>
  )
}

type PendingResolution = { report: AdminReport; status: 'resolved' | 'dismissed' }

export function AdminReportsPage() {
  const { t } = useTranslation()
  const { area } = useStaffArea()
  const [status, setStatus] = useState<ReportStatus>('open')
  const [page, setPage] = useState(1)
  const [pending, setPending] = useState<PendingResolution | null>(null)
  const reportsQuery = useAdminReportsQuery({ status, page })
  const resolveMutation = useResolveReportMutation()
  const hideItemMutation = useCatalogVisibilityMutation()
  const suspendMutation = useSuspendUserMutation()
  const reports = reportsQuery.data?.data ?? []
  const actionError = hideItemMutation.error ?? suspendMutation.error

  function quickAction(report: AdminReport) {
    const target = report.target
    if (!target || target.state === 'hidden' || target.state === 'suspended') return null

    if (target.type === 'product' || target.type === 'service') {
      const type = target.type

      return (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="text-destructive"
          disabled={hideItemMutation.isPending}
          onClick={() =>
            hideItemMutation.mutate({ type, itemId: target.id, hide: true, reason: t(`engagement.reasons.${report.reason}`) })
          }
        >
          {t('admin.moderation.hideItem')}
        </Button>
      )
    }

    // Suspending accounts stays with admins.
    if (target.type === 'user' && area === 'admin') {
      return (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="text-destructive"
          disabled={suspendMutation.isPending}
          onClick={() =>
            suspendMutation.mutate({ userId: target.id, suspend: true, reason: t(`engagement.reasons.${report.reason}`) })
          }
        >
          {t('admin.users.suspend')}
        </Button>
      )
    }

    return null
  }

  return (
    <div>
      <AdminPageHeader title={t('admin.moderation.reportsTitle')} description={t('admin.moderation.reportsDescription')} />

      <div className="mb-6">
        <FilterTabs
          value={status}
          onChange={(next) => {
            setStatus(next)
            setPage(1)
          }}
          options={[
            { value: 'open', label: t('admin.moderation.statuses.open') },
            { value: 'resolved', label: t('admin.moderation.statuses.resolved') },
            { value: 'dismissed', label: t('admin.moderation.statuses.dismissed') },
          ]}
        />
      </div>

      {actionError ? (
        <p className="mb-4 text-sm text-destructive">{getApiErrorMessage(actionError, t('admin.review.error'))}</p>
      ) : null}

      <AdminQueryState
        isLoading={reportsQuery.isLoading}
        error={reportsQuery.error}
        isEmpty={reports.length === 0}
        emptyText={status === 'open' ? t('admin.moderation.noOpenReports') : t('admin.moderation.noReports')}
      />

      {reports.length ? (
        <div className={reportsQuery.isPlaceholderData ? 'space-y-3 opacity-60' : 'space-y-3'}>
          {reports.map((report) => (
            <Card key={report.id} className="rounded-2xl border-border/70 shadow-sm">
              <CardContent className="space-y-2 p-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone="warning">{t(`engagement.reasons.${report.reason}`, { defaultValue: report.reason })}</StatusPill>
                  <span className="text-xs text-muted-foreground">
                    {t('admin.moderation.reportedBy', {
                      name: report.reporter?.name ?? '–',
                      date: formatDateTime(report.created_at, { dateStyle: 'medium', timeStyle: 'short' }),
                    })}
                  </span>
                </div>
                <TargetLine target={report.target} />
                {report.details ? <p className="whitespace-pre-wrap text-muted-foreground">{report.details}</p> : null}
                {report.status !== 'open' ? (
                  <p className="text-xs text-muted-foreground">
                    {t('admin.moderation.handledBy', { name: report.handler ?? '–' })}
                    {report.resolution_note ? ` · ${report.resolution_note}` : ''}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {quickAction(report)}
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        resolveMutation.reset()
                        setPending({ report, status: 'resolved' })
                      }}
                    >
                      {t('admin.moderation.resolve')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        resolveMutation.reset()
                        setPending({ report, status: 'dismissed' })
                      }}
                    >
                      {t('admin.moderation.dismiss')}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
          <PaginationControls
            currentPage={reportsQuery.data?.current_page ?? 1}
            lastPage={reportsQuery.data?.last_page ?? 1}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <ReasonDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null)
        }}
        title={pending?.status === 'dismissed' ? t('admin.moderation.dismissTitle') : t('admin.moderation.resolveTitle')}
        description={
          pending?.status === 'dismissed' ? t('admin.moderation.dismissDescription') : t('admin.moderation.resolveDescription')
        }
        confirmLabel={pending?.status === 'dismissed' ? t('admin.moderation.dismiss') : t('admin.moderation.resolve')}
        variant="default"
        onConfirm={async (note) => {
          if (!pending) return

          try {
            await resolveMutation.mutateAsync({ reportId: pending.report.id, status: pending.status, note })
            setPending(null)
          } catch {
            // The error is rendered inside the dialog.
          }
        }}
        isPending={resolveMutation.isPending}
        errorMessage={resolveMutation.isError ? getApiErrorMessage(resolveMutation.error, t('admin.review.error')) : null}
      />
    </div>
  )
}
