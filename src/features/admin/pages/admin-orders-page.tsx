import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PaginationControls } from '@/components/shared/pagination-controls'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { adminSelectClassName, SearchBar, StatusPill } from '@/features/admin/components/admin-filters'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { ReasonDialog } from '@/features/admin/components/reason-dialog'
import { useAdminOrdersQuery, useRefundOrderItemMutation } from '@/features/admin/hooks/use-admin-operations'
import { useStaffArea } from '@/features/admin/lib/staff-area'
import { orderStatusTone } from '@/features/admin/lib/status-tone'
import type { AdminOrder } from '@/features/admin/types/admin.types'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { formatDateTime, formatMinorMoney } from '@/lib/i18n/format'

const orderStatuses = ['requires_payment', 'paid', 'partially_refunded', 'refunded', 'cancelled'] as const

interface PendingRefund {
  orderId: number
  item: AdminOrder['items'][number]
  currency: string
}

export function AdminOrdersPage() {
  const { t, i18n } = useTranslation()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const ordersQuery = useAdminOrdersQuery({ status, search, page })
  const orders = ordersQuery.data?.data ?? []
  const { area } = useStaffArea()
  // Refunds move money, which stays with admins.
  const canRefund = area === 'admin'
  const refundMutation = useRefundOrderItemMutation()
  const [itemToRefund, setItemToRefund] = useState<PendingRefund | null>(null)
  const [refundNotice, setRefundNotice] = useState<string | null>(null)

  async function handleRefund(reason: string) {
    if (!itemToRefund) return

    try {
      const result = await refundMutation.mutateAsync({
        orderId: itemToRefund.orderId,
        itemId: itemToRefund.item.id,
        reason,
      })
      setItemToRefund(null)
      setRefundNotice(
        t('admin.orders.refunded', {
          amount: formatMinorMoney(result.refund.amount, result.refund.currency_iso, i18n.language),
        }),
      )
    } catch {
      // The error is rendered inside the dialog.
    }
  }

  return (
    <div>
      <AdminPageHeader title={t('admin.orders.title')} description={t('admin.orders.description')} />

      <div className="mb-6">
        <SearchBar
          initialValue={search}
          placeholder={t('admin.orders.searchPlaceholder')}
          onSearch={(value) => {
            setSearch(value)
            setPage(1)
          }}
        >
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
            {orderStatuses.map((option) => (
              <option key={option} value={option}>
                {t(`statuses.${option}`)}
              </option>
            ))}
          </select>
        </SearchBar>
      </div>

      {refundNotice ? <p className="mb-4 text-sm text-primary">{refundNotice}</p> : null}

      <AdminQueryState
        isLoading={ordersQuery.isLoading}
        error={ordersQuery.error}
        isEmpty={orders.length === 0}
        emptyText={t('admin.orders.empty')}
      />

      {orders.length ? (
        <div className={ordersQuery.isPlaceholderData ? 'space-y-3 opacity-60' : 'space-y-3'}>
          {orders.map((order) => (
            <Card key={order.id} className="rounded-2xl border-border/70 shadow-sm">
              <CardContent className="space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-foreground">{t('admin.orders.reference', { id: order.id })}</p>
                    <StatusPill tone={orderStatusTone(order.status)}>
                      {t(`statuses.${order.status}`, { defaultValue: order.status })}
                    </StatusPill>
                  </div>
                  <p className="font-heading font-semibold text-foreground">
                    {formatMinorMoney(order.total_amount, order.currency_iso, i18n.language)}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {order.buyer ? `${order.buyer.name} · ${order.buyer.email}` : '–'} ·{' '}
                  {formatDateTime(order.placed_at ?? order.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
                <ul className="space-y-1 text-sm text-foreground">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-2">
                      <span>
                        {item.quantity}× {item.title ?? '–'} ·{' '}
                        {formatMinorMoney(item.gross_amount, order.currency_iso, i18n.language)}
                      </span>
                      {item.status === 'refunded' ? (
                        <StatusPill tone="danger">{t('statuses.refunded')}</StatusPill>
                      ) : null}
                      {canRefund && item.refundable ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          className="text-destructive"
                          onClick={() => {
                            refundMutation.reset()
                            setRefundNotice(null)
                            setItemToRefund({ orderId: order.id, item, currency: order.currency_iso })
                          }}
                        >
                          {t('admin.orders.refund')}
                        </Button>
                      ) : null}
                      {canRefund && item.kind === 'product' && item.paid_out && item.status !== 'refunded' ? (
                        <span className="text-xs text-muted-foreground">{t('admin.orders.paidOutHint')}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">
                  {t('admin.orders.platformFee', {
                    amount: formatMinorMoney(order.platform_fee_amount, order.currency_iso, i18n.language),
                  })}
                </p>
              </CardContent>
            </Card>
          ))}
          <PaginationControls
            currentPage={ordersQuery.data?.current_page ?? 1}
            lastPage={ordersQuery.data?.last_page ?? 1}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <ReasonDialog
        open={itemToRefund !== null}
        onOpenChange={(open) => {
          if (!open) setItemToRefund(null)
        }}
        title={t('admin.orders.refundTitle')}
        description={
          itemToRefund
            ? t('admin.orders.refundDescription', {
                name: itemToRefund.item.title ?? '',
                amount: formatMinorMoney(itemToRefund.item.gross_amount, itemToRefund.currency, i18n.language),
              })
            : ''
        }
        confirmLabel={t('admin.orders.refund')}
        onConfirm={handleRefund}
        reasonRequired
        isPending={refundMutation.isPending}
        errorMessage={refundMutation.isError ? getApiErrorMessage(refundMutation.error, t('admin.review.error')) : null}
      />
    </div>
  )
}
