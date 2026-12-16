import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'

import { PaginationControls } from '@/components/shared/pagination-controls'
import { Card, CardContent } from '@/components/ui/card'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { ReviewActions } from '@/features/admin/components/review-actions'
import { useAdminPendingListingsQuery, useReviewListingMutation } from '@/features/admin/hooks/use-admin-listings'
import { parsePageParam } from '@/features/admin/lib/parse-page-param'
import type { ListingRecord } from '@/features/listings/types/listing.types'
import { formatDateTime } from '@/lib/i18n/format'

function PendingListingCard({ listing }: { listing: ListingRecord }) {
  const { t } = useTranslation()
  const reviewMutation = useReviewListingMutation()

  return (
    <Card className="rounded-2xl border-border/70 shadow-sm">
      <CardContent className="space-y-4 p-4">
        <div className="space-y-1">
          <h3 className="font-semibold text-foreground">{listing.title}</h3>
          <p className="text-sm text-muted-foreground">
            {listing.user ? `${listing.user.name} (${listing.user.email})` : '–'} ·{' '}
            {t('admin.submittedOn')} {formatDateTime(listing.created_at, { dateStyle: 'medium' })}
          </p>
        </div>

        {listing.description ? <p className="text-sm text-foreground">{listing.description}</p> : null}

        {listing.images.length ? (
          <div className="flex gap-2 overflow-x-auto">
            {listing.images.map((image) =>
              image.image_url ? (
                <a key={image.id} href={image.image_url} target="_blank" rel="noreferrer" className="shrink-0">
                  <img
                    src={image.image_url}
                    alt={listing.title}
                    loading="lazy"
                    className="h-24 w-32 rounded-xl object-cover"
                  />
                </a>
              ) : null,
            )}
          </div>
        ) : null}

        <ReviewActions
          canApprove={Boolean(listing.paid_at)}
          rejectDescription={t('admin.announcements.rejectDescription')}
          onDecision={(decision) => reviewMutation.mutateAsync({ id: listing.id, decision })}
        />
      </CardContent>
    </Card>
  )
}

export function AdminListingsPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePageParam(searchParams.get('page'))
  const listingsQuery = useAdminPendingListingsQuery(page)
  const listings = listingsQuery.data?.data ?? []

  return (
    <div>
      <AdminPageHeader title={t('admin.announcements.title')} description={t('admin.announcements.description')} />

      <AdminQueryState
        isLoading={listingsQuery.isLoading}
        error={listingsQuery.error}
        isEmpty={listings.length === 0}
        emptyText={t('admin.announcements.empty')}
      />

      {listings.length ? (
        <div className="space-y-4">
          {listings.map((listing) => (
            <PendingListingCard key={listing.id} listing={listing} />
          ))}
          <PaginationControls
            currentPage={listingsQuery.data?.current_page ?? 1}
            lastPage={listingsQuery.data?.last_page ?? 1}
            onPageChange={(nextPage) => setSearchParams(nextPage > 1 ? { page: String(nextPage) } : {})}
          />
        </div>
      ) : null}
    </div>
  )
}
