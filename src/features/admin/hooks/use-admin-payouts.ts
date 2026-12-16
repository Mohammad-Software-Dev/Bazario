import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getPayouts, payAll, payUser } from '@/features/admin/api/admin-api'

export function useAdminPayoutsQuery() {
  return useQuery({
    queryKey: ['admin', 'payouts'],
    queryFn: getPayouts,
  })
}

export function usePayUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: number) => payUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] })
    },
  })
}

export function usePayAllMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: payAll,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] })
    },
  })
}
