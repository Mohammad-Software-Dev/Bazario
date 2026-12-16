import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getPendingListings, reviewListing } from '@/features/admin/api/admin-api'
import type { ReviewDecision } from '@/features/admin/types/admin.types'

export function useAdminPendingListingsQuery(page = 1) {
  return useQuery({
    queryKey: ['admin', 'listings', 'pending', page],
    queryFn: () => getPendingListings(page),
  })
}

export function useReviewListingMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: ReviewDecision }) => reviewListing(id, decision),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'listings'] })
    },
  })
}
