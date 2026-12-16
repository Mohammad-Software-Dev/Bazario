import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { PaginationControls } from '@/components/shared/pagination-controls'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { AdminAvatar } from '@/features/admin/components/admin-avatar'
import { adminSelectClassName, FilterTabs, SearchBar, StatusPill } from '@/features/admin/components/admin-filters'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { useAdminShopsQuery, useChangeShopStatusMutation } from '@/features/admin/hooks/use-admin-operations'
import type { AdminShop, ShopStatus, ShopType } from '@/features/admin/types/admin.types'
import { getApiErrorMessage } from '@/lib/api/api-error'

export function AdminShopsPage() {
  const { t } = useTranslation()
  const [type, setType] = useState<ShopType>('seller')
  const [status, setStatus] = useState<ShopStatus | ''>('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pending, setPending] = useState<AdminShop | null>(null)
  const shopsQuery = useAdminShopsQuery({ type, status, search, page })
  const statusMutation = useChangeShopStatusMutation()
  const shops = shopsQuery.data?.data ?? []
  const pendingAction = pending?.status === 'approved' ? 'suspend' : 'reactivate'

  async function handleConfirm() {
    if (!pending) return

    try {
      await statusMutation.mutateAsync({ type: pending.type, shopId: pending.id, action: pendingAction })
      setPending(null)
    } catch {
      // The error is rendered inside the dialog.
    }
  }

  return (
    <div>
      <AdminPageHeader title={t('admin.shops.title')} description={t('admin.shops.description')} />

      <div className="mb-6 space-y-3">
        <FilterTabs
          value={type}
          onChange={(next) => {
            setType(next)
            setPage(1)
          }}
          options={[
            { value: 'seller', label: t('admin.users.roles.seller') },
            { value: 'service_provider', label: t('admin.users.roles.service_provider') },
          ]}
        />
        <SearchBar
          initialValue={search}
          placeholder={t('admin.shops.searchPlaceholder')}
          onSearch={(value) => {
            setSearch(value)
            setPage(1)
          }}
        >
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ShopStatus | '')
              setPage(1)
            }}
            aria-label={t('admin.shops.statusFilter')}
            className={adminSelectClassName}
          >
            <option value="">{t('admin.shops.allStatuses')}</option>
            <option value="approved">{t('admin.shops.status.approved')}</option>
            <option value="suspended">{t('admin.shops.status.suspended')}</option>
          </select>
        </SearchBar>
      </div>

      <AdminQueryState
        isLoading={shopsQuery.isLoading}
        error={shopsQuery.error}
        isEmpty={shops.length === 0}
        emptyText={t('admin.shops.empty')}
      />

      {shops.length ? (
        <div className={shopsQuery.isPlaceholderData ? 'space-y-3 opacity-60' : 'space-y-3'}>
          {shops.map((shop) => (
            <Card key={shop.id} className="rounded-2xl border-border/70 shadow-sm">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <AdminAvatar name={shop.name} logoUrl={shop.logo_url} className="size-10" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-foreground">{shop.name}</p>
                    <StatusPill tone={shop.status === 'approved' ? 'success' : 'danger'}>
                      {t(`admin.shops.status.${shop.status}`)}
                    </StatusPill>
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {shop.owner ? `${shop.owner.name} · ${shop.owner.email}` : '–'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t(type === 'seller' ? 'admin.shops.productsCount' : 'admin.shops.servicesCount', {
                      count: shop.items_count,
                    })}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={shop.status === 'approved' ? 'outline' : 'default'}
                  className={shop.status === 'approved' ? 'text-destructive' : undefined}
                  onClick={() => {
                    statusMutation.reset()
                    setPending(shop)
                  }}
                >
                  {shop.status === 'approved' ? t('admin.shops.suspend') : t('admin.shops.reactivate')}
                </Button>
              </CardContent>
            </Card>
          ))}
          <PaginationControls
            currentPage={shopsQuery.data?.current_page ?? 1}
            lastPage={shopsQuery.data?.last_page ?? 1}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null)
        }}
        title={pendingAction === 'suspend' ? t('admin.shops.suspendTitle') : t('admin.shops.reactivateTitle')}
        description={
          statusMutation.isError
            ? getApiErrorMessage(statusMutation.error, t('admin.review.error'))
            : t(pendingAction === 'suspend' ? 'admin.shops.suspendDescription' : 'admin.shops.reactivateDescription', {
                name: pending?.name ?? '',
              })
        }
        confirmLabel={pendingAction === 'suspend' ? t('admin.shops.suspend') : t('admin.shops.reactivate')}
        onConfirm={handleConfirm}
        isPending={statusMutation.isPending}
        variant={pendingAction === 'suspend' ? 'destructive' : 'default'}
      />
    </div>
  )
}
