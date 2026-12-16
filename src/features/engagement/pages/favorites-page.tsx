import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { Card, CardContent } from '@/components/ui/card'
import { FavoriteButton } from '@/features/engagement/components/favorite-button'
import { RatingBadge } from '@/features/engagement/components/rating-stars'
import { useFavoritesQuery } from '@/features/engagement/hooks/use-engagement'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { resolveMediaUrl } from '@/lib/api/asset-url'
import { formatMoney } from '@/lib/i18n/format'

export function FavoritesPage() {
  const { t, i18n } = useTranslation()
  const favoritesQuery = useFavoritesQuery()
  const favorites = favoritesQuery.data ?? []

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 md:py-12">
      <section className="space-y-2">
        <h1 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">{t('engagement.favoritesTitle')}</h1>
        <p className="text-sm text-muted-foreground">{t('engagement.favoritesDescription')}</p>
      </section>

      {favoritesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="aspect-[4/3] animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : null}

      {favoritesQuery.isError ? (
        <Card>
          <CardContent className="py-6 text-sm text-destructive">
            {getApiErrorMessage(favoritesQuery.error, t('engagement.favoritesError'))}
          </CardContent>
        </Card>
      ) : null}

      {!favoritesQuery.isLoading && !favoritesQuery.isError && favorites.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 py-8 text-sm text-muted-foreground">
            <p>{t('engagement.favoritesEmpty')}</p>
            <div className="flex gap-4">
              <Link to="/products" className="font-medium text-foreground underline underline-offset-4">
                {t('common.products')}
              </Link>
              <Link to="/services" className="font-medium text-foreground underline underline-offset-4">
                {t('common.services')}
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {favorites.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {favorites.map((item) => {
            const imageUrl = resolveMediaUrl(item.image_url)
            const price = item.price === null ? null : Number(item.price)
            const href = item.type === 'product' ? `/products/${item.id}` : `/services/${item.id}`

            return (
              <Link
                key={`${item.type}-${item.id}`}
                to={href}
                className="relative flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="aspect-[4/3] bg-muted">
                  {imageUrl ? <img src={imageUrl} alt={item.title ?? ''} loading="lazy" className="h-full w-full object-cover" /> : null}
                </div>
                <FavoriteButton type={item.type} id={item.id} className="absolute end-2 top-2" />
                <div className="space-y-1 p-4">
                  <p className="line-clamp-2 font-semibold text-foreground">{item.title}</p>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <RatingBadge average={item.rating_average} count={item.rating_count} />
                    {price !== null && Number.isFinite(price) ? (
                      <span className="font-semibold text-foreground">{formatMoney(price, item.currency_iso || 'EUR', i18n.language)}</span>
                    ) : null}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
