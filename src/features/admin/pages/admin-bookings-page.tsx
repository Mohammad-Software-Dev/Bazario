import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PaginationControls } from '@/components/shared/pagination-controls'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { adminSelectClassName, StatusPill } from '@/features/admin/components/admin-filters'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { ReasonDialog } from '@/features/admin/components/reason-dialog'
import { useAdminBookingsQuery, useCancelBookingMutation } from '@/features/admin/hooks/use-admin-operations'
import { useStaffArea } from '@/features/admin/lib/staff-area'
import { orderStatusTone } from '@/features/admin/lib/status-tone'
import type { AdminBooking } from '@/features/admin/types/admin.types'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { formatDateTime, formatMinorMoney } from '@/lib/i18n/format'

const bookingStatuses = ['requested', 'confirmed', 'completed', 'cancelled_by_customer', 'cancelled_by_provider'] as const

export function AdminBookingsPage() {
  const { t, i18n } = useTranslation()
  const { area } = useStaffArea()
  // Cancelling refunds money, which stays with admins.
  const canCancel = area === 'admin'
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [bookingToCancel, setBookingToCancel] = useState<AdminBooking | null>(null)
  const [refundNotice, setRefundNotice] = useState<string | null>(null)
  const bookingsQuery = useAdminBookingsQuery({ status, page })
  const cancelMutation = useCancelBookingMutation()
  const bookings = bookingsQuery.data?.data ?? []

  async function handleCancel(reason: string) {
    if (!bookingToCancel) return

    try {
      const result = await cancelMutation.mutateAsync({ bookingId: bookingToCancel.id, reason })
      setBookingToCancel(null)
      setRefundNotice(
        result.refund
          ? t('admin.bookings.refunded', {
              amount: formatMinorMoney(result.refund.amount, result.refund.currency_iso, i18n.language),
            })
          : t('admin.bookings.cancelledWithoutRefund'),
      )
    } catch {
      // The error is rendered inside the dialog.
    }
  }

  return (
    <div>
      <AdminPageHeader title={t('admin.bookings.title')} description={t('admin.bookings.description')} />

      <div className="mb-6">
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
          aria-label={t('admin.orders.statusFilter')}
          className={adminSelectClassName}
        >
          <option value="">{t('admin.shops.allStatuses')}</option>
          {bookingStatuses.map((option) => (
            <option key={option} value={option}>
              {t(`statuses.${option}`)}
            </option>
          ))}
        </select>
      </div>

      {refundNotice ? <p className="mb-4 text-sm text-primary">{refundNotice}</p> : null}

      <AdminQueryState
        isLoading={bookingsQuery.isLoading}
        error={bookingsQuery.error}
        isEmpty={bookings.length === 0}
        emptyText={t('admin.bookings.empty')}
      />

      {bookings.length ? (
        <div className={bookingsQuery.isPlaceholderData ? 'space-y-3 opacity-60' : 'space-y-3'}>
          {bookings.map((booking) => (
            <Card key={booking.id} className="rounded-2xl border-border/70 shadow-sm">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-foreground">{booking.service_title ?? '–'}</p>
                    <StatusPill tone={orderStatusTone(booking.status)}>
                      {t(`statuses.${booking.status}`, { defaultValue: booking.status })}
                    </StatusPill>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {formatDateTime(booking.starts_at, { dateStyle: 'medium', timeStyle: 'short' })}
                    {booking.amount !== null && booking.currency_iso
                      ? ` · ${formatMinorMoney(booking.amount, booking.currency_iso, i18n.language)}`
                      : ''}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {t('admin.bookings.parties', {
                      customer: booking.customer?.name ?? '–',
                      provider: booking.provider?.name ?? '–',
                    })}
                  </p>
                  {booking.cancellation_reason ? (
                    <p className="text-xs text-muted-foreground">{booking.cancellation_reason}</p>
                  ) : null}
                </div>
                {canCancel && booking.can_cancel ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    onClick={() => {
                      cancelMutation.reset()
                      setRefundNotice(null)
                      setBookingToCancel(booking)
                    }}
                  >
                    {t('admin.bookings.cancel')}
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ))}
          <PaginationControls
            currentPage={bookingsQuery.data?.current_page ?? 1}
            lastPage={bookingsQuery.data?.last_page ?? 1}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <ReasonDialog
        open={bookingToCancel !== null}
        onOpenChange={(open) => {
          if (!open) setBookingToCancel(null)
        }}
        title={t('admin.bookings.cancelTitle')}
        description={t('admin.bookings.cancelDescription')}
        confirmLabel={t('admin.bookings.cancel')}
        onConfirm={handleCancel}
        reasonRequired
        isPending={cancelMutation.isPending}
        errorMessage={cancelMutation.isError ? getApiErrorMessage(cancelMutation.error, t('admin.review.error')) : null}
      />
    </div>
  )
}
