import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getPendingAds, reviewAd } from '@/features/admin/api/admin-api'
import type { ReviewDecision } from '@/features/admin/types/admin.types'

export function useAdminPendingAdsQuery(page = 1) {
  return useQuery({
    queryKey: ['admin', 'ads', 'pending', page],
    queryFn: () => getPendingAds(page),
  })
}

export function useReviewAdMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: ReviewDecision }) => reviewAd(id, decision),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'ads'] })
    },
  })
}
