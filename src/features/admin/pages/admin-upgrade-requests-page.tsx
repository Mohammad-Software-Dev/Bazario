import { useTranslation } from 'react-i18next'

import { Card, CardContent } from '@/components/ui/card'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { ReviewActions } from '@/features/admin/components/review-actions'
import {
  useAdminUpgradeRequestsQuery,
  useReviewUpgradeRequestMutation,
} from '@/features/admin/hooks/use-admin-upgrade-requests'
import type {
  SellerUpgradeRequest,
  ServiceProviderUpgradeRequest,
} from '@/features/admin/types/admin.types'
import { buildAssetUrl, resolveMediaUrl } from '@/lib/api/asset-url'
import { formatDateTime } from '@/lib/i18n/format'

type UpgradeRequestItem =
  | { kind: 'seller'; request: SellerUpgradeRequest }
  | { kind: 'service_provider'; request: ServiceProviderUpgradeRequest }

function UpgradeRequestCard({ item }: { item: UpgradeRequestItem }) {
  const { t } = useTranslation()
  const reviewMutation = useReviewUpgradeRequestMutation()
  const { request } = item
  const title = item.kind === 'seller' ? item.request.store_name : item.request.name
  const logoUrl = resolveMediaUrl(request.logo_url, request.logo)

  return (
    <Card className="rounded-2xl border-border/70 shadow-sm">
      <CardContent className="flex flex-col gap-4 p-4 md:flex-row md:items-start">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-muted">
          {logoUrl ? (
            <img src={logoUrl} alt={title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              {t('common.noImage')}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-foreground">{title}</h3>
            <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
              {item.kind === 'seller' ? t('admin.upgradeRequests.seller') : t('admin.upgradeRequests.serviceProvider')}
            </span>
          </div>

          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {item.kind === 'seller' ? (
              <div>
                <dt className="inline text-muted-foreground">{t('admin.upgradeRequests.owner')}: </dt>
                <dd className="inline text-foreground">{item.request.store_owner_name}</dd>
              </div>
            ) : null}
            <div>
              <dt className="inline text-muted-foreground">{t('admin.upgradeRequests.user')}: </dt>
              <dd className="inline text-foreground">
                {request.user ? `${request.user.name} (${request.user.email})` : '–'}
              </dd>
            </div>
            {request.user?.phone ? (
              <div>
                <dt className="inline text-muted-foreground">{t('admin.upgradeRequests.phone')}: </dt>
                <dd className="inline text-foreground">{request.user.phone}</dd>
              </div>
            ) : null}
            <div>
              <dt className="inline text-muted-foreground">{t('admin.upgradeRequests.address')}: </dt>
              <dd className="inline text-foreground">{request.address}</dd>
            </div>
            <div>
              <dt className="inline text-muted-foreground">{t('admin.submittedOn')}: </dt>
              <dd className="inline text-foreground">
                {formatDateTime(request.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
              </dd>
            </div>
          </dl>

          {request.description ? <p className="text-sm text-muted-foreground">{request.description}</p> : null}

          {request.attachments.length ? (
            <div className="flex flex-wrap gap-2">
              {request.attachments.map((attachment) => (
                <a
                  key={attachment.id}
                  href={buildAssetUrl(attachment.file) ?? undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-border/70 px-2.5 py-1 text-xs text-foreground underline-offset-4 hover:underline"
                >
                  {attachment.name ?? t('admin.upgradeRequests.attachment')}
                </a>
              ))}
            </div>
          ) : null}

          <ReviewActions
            rejectDescription={t('admin.upgradeRequests.rejectDescription')}
            onDecision={(decision) => reviewMutation.mutateAsync({ kind: item.kind, id: request.id, decision })}
          />
        </div>
      </CardContent>
    </Card>
  )
}

export function AdminUpgradeRequestsPage() {
  const { t } = useTranslation()
  const upgradeRequestsQuery = useAdminUpgradeRequestsQuery()
  const items: UpgradeRequestItem[] = [
    ...(upgradeRequestsQuery.data?.sellers ?? []).map((request) => ({ kind: 'seller' as const, request })),
    ...(upgradeRequestsQuery.data?.service_providers ?? []).map((request) => ({
      kind: 'service_provider' as const,
      request,
    })),
  ]

  return (
    <div>
      <AdminPageHeader
        title={t('admin.upgradeRequests.title')}
        description={t('admin.upgradeRequests.description')}
      />

      <AdminQueryState
        isLoading={upgradeRequestsQuery.isLoading}
        error={upgradeRequestsQuery.error}
        isEmpty={items.length === 0}
        emptyText={t('admin.upgradeRequests.empty')}
      />

      {items.length ? (
        <div className="space-y-4">
          {items.map((item) => (
            <UpgradeRequestCard key={`${item.kind}-${item.request.id}`} item={item} />
          ))}
        </div>
      ) : null}
    </div>
  )
}
