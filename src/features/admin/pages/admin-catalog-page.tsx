import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PaginationControls } from '@/components/shared/pagination-controls'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { adminSelectClassName, FilterTabs, SearchBar, StatusPill } from '@/features/admin/components/admin-filters'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { ReasonDialog } from '@/features/admin/components/reason-dialog'
import { useAdminCatalogQuery, useCatalogVisibilityMutation } from '@/features/admin/hooks/use-admin-operations'
import type { AdminCatalogItem, CatalogType } from '@/features/admin/types/admin.types'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { resolveMediaUrl } from '@/lib/api/asset-url'
import { formatMoney } from '@/lib/i18n/format'

type Visibility = 'visible' | 'hidden' | ''

export function AdminCatalogPage() {
  const { t, i18n } = useTranslation()
  const [type, setType] = useState<CatalogType>('product')
  const [visibility, setVisibility] = useState<Visibility>('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [itemToHide, setItemToHide] = useState<AdminCatalogItem | null>(null)
  const catalogQuery = useAdminCatalogQuery({ type, visibility, search, page })
  const visibilityMutation = useCatalogVisibilityMutation()
  const items = catalogQuery.data?.data ?? []

  async function handleHide(reason: string) {
    if (!itemToHide) return

    try {
      await visibilityMutation.mutateAsync({ type: itemToHide.type, itemId: itemToHide.id, hide: true, reason })
      setItemToHide(null)
    } catch {
      // The error is rendered inside the dialog.
    }
  }

  return (
    <div>
      <AdminPageHeader title={t('admin.catalog.title')} description={t('admin.catalog.description')} />

      <div className="mb-6 space-y-3">
        <FilterTabs
          value={type}
          onChange={(next) => {
            setType(next)
            setPage(1)
          }}
          options={[
            { value: 'product', label: t('common.products') },
            { value: 'service', label: t('common.services') },
          ]}
        />
        <SearchBar
          initialValue={search}
          placeholder={t('admin.catalog.searchPlaceholder')}
          onSearch={(value) => {
            setSearch(value)
            setPage(1)
          }}
        >
          <select
            value={visibility}
            onChange={(event) => {
              setVisibility(event.target.value as Visibility)
              setPage(1)
            }}
            aria-label={t('admin.catalog.visibilityFilter')}
            className={adminSelectClassName}
          >
            <option value="">{t('admin.catalog.allItems')}</option>
            <option value="visible">{t('admin.catalog.visible')}</option>
            <option value="hidden">{t('admin.catalog.hidden')}</option>
          </select>
        </SearchBar>
      </div>

      <AdminQueryState
        isLoading={catalogQuery.isLoading}
        error={catalogQuery.error}
        isEmpty={items.length === 0}
        emptyText={t('admin.catalog.empty')}
      />

      {items.length ? (
        <div className={catalogQuery.isPlaceholderData ? 'space-y-3 opacity-60' : 'space-y-3'}>
          {items.map((item) => {
            const imageUrl = resolveMediaUrl(item.image_url)
            const price = item.price === null ? null : Number(item.price)

            return (
              <Card key={`${item.type}-${item.id}`} className="rounded-2xl border-border/70 shadow-sm">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="h-16 w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:w-20">
                    {imageUrl ? <img src={imageUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold text-foreground">{item.title}</p>
                      {item.hidden_at ? <StatusPill tone="danger">{t('admin.catalog.hidden')}</StatusPill> : null}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">
                      {[item.shop_name, item.owner?.email].filter(Boolean).join(' · ')}
                      {price !== null && Number.isFinite(price)
                        ? ` · ${formatMoney(price, item.currency_iso || 'EUR', i18n.language)}`
                        : ''}
                    </p>
                    {item.hidden_reason ? (
                      <p className="text-xs text-destructive">
                        {t('admin.catalog.hiddenReason', { reason: item.hidden_reason })}
                      </p>
                    ) : null}
                  </div>
                  {item.hidden_at ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => visibilityMutation.mutate({ type: item.type, itemId: item.id, hide: false })}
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
                        setItemToHide(item)
                      }}
                    >
                      {t('admin.catalog.hide')}
                    </Button>
                  )}
                </CardContent>
              </Card>
            )
          })}
          <PaginationControls
            currentPage={catalogQuery.data?.current_page ?? 1}
            lastPage={catalogQuery.data?.last_page ?? 1}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <ReasonDialog
        open={itemToHide !== null}
        onOpenChange={(open) => {
          if (!open) setItemToHide(null)
        }}
        title={t('admin.catalog.hideTitle')}
        description={t('admin.catalog.hideDescription', { name: itemToHide?.title ?? '' })}
        confirmLabel={t('admin.catalog.hide')}
        onConfirm={handleHide}
        isPending={visibilityMutation.isPending}
        errorMessage={
          visibilityMutation.isError ? getApiErrorMessage(visibilityMutation.error, t('admin.review.error')) : null
        }
      />
    </div>
  )
}
