import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  addFavorite,
  deleteReview,
  getFavoriteIds,
  getFavorites,
  getReviews,
  removeFavorite,
  reportContent,
  saveReview,
} from '@/features/engagement/api/engagement-api'
import type { FavoriteIds, ItemType, ReportReason, ReportTargetType } from '@/features/engagement/types/engagement.types'
import { useAuth } from '@/lib/auth/use-auth'

// Reviews depend on who is asking (can_review, my_review), so the session
// is part of the key.
export function useReviewsQuery(type: ItemType, id: number, page = 1) {
  const { session } = useAuth()

  return useQuery({
    queryKey: ['reviews', type, id, page, session?.user.id ?? null],
    queryFn: () => getReviews(type, id, page),
  })
}

function useInvalidateItem(type: ItemType, id: number) {
  const queryClient = useQueryClient()

  return () => {
    queryClient.invalidateQueries({ queryKey: ['reviews', type, id] })
    // The detail page and lists show the average rating too.
    queryClient.invalidateQueries({ queryKey: [type === 'product' ? 'products' : 'services'] })
    queryClient.invalidateQueries({ queryKey: [type, id] })
  }
}

export function useSaveReviewMutation(type: ItemType, id: number) {
  const invalidate = useInvalidateItem(type, id)

  return useMutation({
    mutationFn: (payload: { rating: number; comment: string }) => saveReview(type, id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteReviewMutation(type: ItemType, id: number) {
  const invalidate = useInvalidateItem(type, id)

  return useMutation({
    mutationFn: (reviewId: number) => deleteReview(reviewId),
    onSuccess: invalidate,
  })
}

export function useReportMutation() {
  return useMutation({
    mutationFn: (payload: { type: ReportTargetType; id: number; reason: ReportReason; details: string }) =>
      reportContent(payload),
  })
}

export function useFavoriteIdsQuery() {
  const { isAuthenticated, session } = useAuth()

  return useQuery({
    queryKey: ['favorites', 'ids', session?.user.id ?? null],
    queryFn: getFavoriteIds,
    enabled: isAuthenticated,
    staleTime: 60_000,
  })
}

export function useFavoritesQuery() {
  const { session } = useAuth()

  return useQuery({
    queryKey: ['favorites', 'list', session?.user.id ?? null],
    queryFn: getFavorites,
  })
}

export function useToggleFavoriteMutation() {
  const queryClient = useQueryClient()
  const { session } = useAuth()
  const idsKey = ['favorites', 'ids', session?.user.id ?? null]

  return useMutation({
    mutationFn: ({ type, id, saved }: { type: ItemType; id: number; saved: boolean }) =>
      saved ? removeFavorite(type, id) : addFavorite(type, id),
    // The heart flips right away and rolls back if the request fails.
    onMutate: async ({ type, id, saved }) => {
      await queryClient.cancelQueries({ queryKey: idsKey })
      const previous = queryClient.getQueryData<FavoriteIds>(idsKey)

      queryClient.setQueryData<FavoriteIds>(idsKey, (current) => {
        const base = current ?? { product: [], service: [] }
        const ids = base[type] ?? []

        return { ...base, [type]: saved ? ids.filter((value) => value !== id) : [...ids, id] }
      })

      return { previous }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(idsKey, context?.previous)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] })
    },
  })
}
