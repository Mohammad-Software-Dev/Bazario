import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { PaginationControls } from '@/components/shared/pagination-controls'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RatingInput, RatingStars } from '@/features/engagement/components/rating-stars'
import {
  useDeleteReviewMutation,
  useReviewsQuery,
  useSaveReviewMutation,
} from '@/features/engagement/hooks/use-engagement'
import type { ItemType, Review } from '@/features/engagement/types/engagement.types'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { formatDateTime } from '@/lib/i18n/format'

function ReviewForm({ type, id, existing }: { type: ItemType; id: number; existing: Review | null }) {
  const { t } = useTranslation()
  const saveMutation = useSaveReviewMutation(type, id)
  const deleteMutation = useDeleteReviewMutation(type, id)
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [comment, setComment] = useState(existing?.comment ?? '')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      await saveMutation.mutateAsync({ rating, comment: comment.trim() })
    } catch {
      // The error is rendered below.
    }
  }

  return (
    <form className="space-y-3 rounded-xl border border-border/70 p-4" onSubmit={handleSubmit}>
      <p className="text-sm font-medium text-foreground">
        {existing ? t('engagement.editYourReview') : t('engagement.writeReview')}
      </p>
      <RatingInput value={rating} onChange={setRating} />
      <div className="space-y-2">
        <Label htmlFor={`review-comment-${type}-${id}`}>{t('engagement.commentOptional')}</Label>
        <Textarea
          id={`review-comment-${type}-${id}`}
          value={comment}
          maxLength={2000}
          onChange={(event) => setComment(event.target.value)}
        />
      </div>

      {saveMutation.isError ? (
        <p className="text-sm text-destructive">{getApiErrorMessage(saveMutation.error, t('engagement.reviewError'))}</p>
      ) : null}
      {saveMutation.isSuccess ? <p className="text-sm text-primary">{t('engagement.reviewSaved')}</p> : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={rating === 0 || saveMutation.isPending}>
          {saveMutation.isPending ? t('common.saving') : t('engagement.submitReview')}
        </Button>
        {existing ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => deleteMutation.mutate(existing.id)}
            disabled={deleteMutation.isPending}
          >
            {t('engagement.deleteReview')}
          </Button>
        ) : null}
      </div>
    </form>
  )
}

// Ratings summary, the signed-in buyer's own review form, and all reviews.
export function ReviewsSection({ type, id }: { type: ItemType; id: number }) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const reviewsQuery = useReviewsQuery(type, id, page)
  const data = reviewsQuery.data
  const reviews = data?.reviews.data ?? []

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('engagement.reviews')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {reviewsQuery.isLoading ? <div className="h-16 animate-pulse rounded-xl bg-muted" /> : null}

        {data ? (
          <div className="flex flex-wrap items-center gap-3">
            {data.summary.count > 0 && data.summary.average !== null ? (
              <>
                <span className="font-heading text-3xl font-semibold text-foreground">{data.summary.average}</span>
                <div className="space-y-1">
                  <RatingStars value={data.summary.average} />
                  <p className="text-xs text-muted-foreground">
                    {t('engagement.reviewCount', { count: data.summary.count })}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{t('engagement.noReviews')}</p>
            )}
          </div>
        ) : null}

        {data?.can_review ? (
          <ReviewForm key={data.my_review?.id ?? 'new'} type={type} id={id} existing={data.my_review} />
        ) : null}

        {reviews.length ? (
          <ul className="space-y-4">
            {reviews.map((review) => (
              <li key={review.id} className="space-y-1 border-t border-border/70 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <RatingStars value={review.rating} />
                  <span className="text-sm font-medium text-foreground">{review.author ?? t('engagement.anonymous')}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(review.created_at, { dateStyle: 'medium' })}
                  </span>
                </div>
                {review.comment ? (
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">{review.comment}</p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        <PaginationControls
          currentPage={data?.reviews.current_page ?? 1}
          lastPage={data?.reviews.last_page ?? 1}
          onPageChange={setPage}
        />
      </CardContent>
    </Card>
  )
}
