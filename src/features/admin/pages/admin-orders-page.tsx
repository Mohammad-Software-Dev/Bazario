import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PaginationControls } from '@/components/shared/pagination-controls'
import { Card, CardContent } from '@/components/ui/card'
import { adminSelectClassName, SearchBar, StatusPill } from '@/features/admin/components/admin-filters'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { useAdminOrdersQuery } from '@/features/admin/hooks/use-admin-operations'
import { orderStatusTone } from '@/features/admin/lib/status-tone'
import { formatDateTime, formatMinorMoney } from '@/lib/i18n/format'

const orderStatuses = ['requires_payment', 'paid', 'partially_refunded', 'refunded', 'cancelled'] as const

export function AdminOrdersPage() {
  const { t, i18n } = useTranslation()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const ordersQuery = useAdminOrdersQuery({ status, search, page })
  const orders = ordersQuery.data?.data ?? []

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
                <ul className="text-sm text-foreground">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      {item.quantity}× {item.title ?? '–'} ·{' '}
                      {formatMinorMoney(item.gross_amount, order.currency_iso, i18n.language)}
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
    </div>
  )
}
