import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  getUpgradeRequests,
  reviewSellerRequest,
  reviewServiceProviderRequest,
} from '@/features/admin/api/admin-api'
import type { ReviewDecision } from '@/features/admin/types/admin.types'

export function useAdminUpgradeRequestsQuery() {
  return useQuery({
    queryKey: ['admin', 'upgrade-requests'],
    queryFn: getUpgradeRequests,
  })
}

interface ReviewUpgradeRequestVariables {
  kind: 'seller' | 'service_provider'
  id: number
  decision: ReviewDecision
}

export function useReviewUpgradeRequestMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ kind, id, decision }: ReviewUpgradeRequestVariables) =>
      kind === 'seller' ? reviewSellerRequest(id, decision) : reviewServiceProviderRequest(id, decision),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'upgrade-requests'] })
    },
  })
}
