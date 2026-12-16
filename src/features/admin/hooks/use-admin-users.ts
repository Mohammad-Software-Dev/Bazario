import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { deleteAdminUser, getAdminUsers, updateAdminUserRole } from '@/features/admin/api/admin-api'
import type { AdminUsersFilters, StaffRoleChoice } from '@/features/admin/types/admin.types'

export function useAdminUsersQuery(filters: AdminUsersFilters) {
  return useQuery({
    queryKey: ['admin', 'users', filters],
    queryFn: () => getAdminUsers(filters),
    // Keeps the current list on screen while the next page or search loads.
    placeholderData: keepPreviousData,
  })
}

export function useUpdateAdminUserRoleMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: StaffRoleChoice }) => updateAdminUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] })
    },
  })
}

export function useDeleteAdminUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: number) => deleteAdminUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      // A deleted seller or provider drops out of the payout list too.
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] })
    },
  })
}
