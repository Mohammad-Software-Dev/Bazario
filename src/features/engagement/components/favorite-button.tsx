import { Heart } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { useFavoriteIdsQuery, useToggleFavoriteMutation } from '@/features/engagement/hooks/use-engagement'
import type { ItemType } from '@/features/engagement/types/engagement.types'
import { useAuth } from '@/lib/auth/use-auth'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/ui-store'

interface FavoriteButtonProps {
  type: ItemType
  id: number
  className?: string
}

export function FavoriteButton({ type, id, className }: FavoriteButtonProps) {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  const openLoginDialog = useUiStore((state) => state.openLoginDialog)
  const idsQuery = useFavoriteIdsQuery()
  const toggleMutation = useToggleFavoriteMutation()
  const saved = Boolean(idsQuery.data?.[type]?.includes(id))

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    // The button sits inside card links; it must not open the item.
    event.preventDefault()
    event.stopPropagation()

    if (!isAuthenticated) {
      openLoginDialog()
      return
    }

    toggleMutation.mutate({ type, id, saved })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={saved}
      aria-label={saved ? t('engagement.removeFavorite') : t('engagement.addFavorite')}
      title={saved ? t('engagement.removeFavorite') : t('engagement.addFavorite')}
      className={cn(
        'inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-background/90 shadow-sm transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      <Heart className={cn('size-4', saved ? 'fill-rose-500 text-rose-500' : 'text-foreground')} />
    </button>
  )
}
