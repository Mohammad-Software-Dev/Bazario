import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

interface RatingStarsProps {
  value: number
  className?: string
}

// Read-only stars, filled to the nearest half.
export function RatingStars({ value, className }: RatingStarsProps) {
  const { t } = useTranslation()
  const rounded = Math.round(value * 2) / 2

  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} role="img" aria-label={t('engagement.ratingLabel', { value: rounded })}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden="true"
          className={cn(
            'size-4',
            rounded >= star ? 'fill-amber-400 text-amber-400' : rounded >= star - 0.5 ? 'fill-amber-400/50 text-amber-400' : 'text-muted-foreground/40',
          )}
        />
      ))}
    </span>
  )
}

// Compact "★ 4.3 (12)" for cards; nothing until the first review.
export function RatingBadge({ average, count }: { average?: number | string | null; count?: number | null }) {
  const { i18n } = useTranslation()
  const value = average === null || average === undefined ? null : Number(average)

  if (!count || value === null || !Number.isFinite(value)) {
    return null
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
      <Star aria-hidden="true" className="size-3.5 fill-amber-400 text-amber-400" />
      {value.toLocaleString(i18n.language, { maximumFractionDigits: 1 })}
      <span className="text-muted-foreground">({count})</span>
    </span>
  )
}

interface RatingInputProps {
  value: number
  onChange: (value: number) => void
}

export function RatingInput({ value, onChange }: RatingInputProps) {
  const { t } = useTranslation()

  return (
    <div role="radiogroup" aria-label={t('engagement.yourRating')} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={t('engagement.starCount', { count: star })}
          onClick={() => onChange(star)}
          className="cursor-pointer rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Star className={cn('size-6', value >= star ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40')} />
        </button>
      ))}
    </div>
  )
}
