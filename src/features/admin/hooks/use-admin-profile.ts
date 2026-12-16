import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getAdminProfile, updateAdminPassword, updateAdminProfile } from '@/features/admin/api/admin-api'
import { useAdminSessionStore } from '@/features/admin/lib/admin-session'
import type { UpdateAdminProfilePayload } from '@/features/admin/types/admin.types'
import type { UpdatePasswordPayload } from '@/features/auth/types/auth.types'

export function useAdminProfileQuery(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'profile'],
    queryFn: getAdminProfile,
    enabled,
  })
}

export function useUpdateAdminProfileMutation() {
  const queryClient = useQueryClient()
  const updateUser = useAdminSessionStore((state) => state.updateUser)

  return useMutation({
    mutationFn: (payload: UpdateAdminProfilePayload) => updateAdminProfile(payload),
    onSuccess: (profile) => {
      queryClient.setQueryData(['admin', 'profile'], profile)
      updateUser({
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        logo_url: profile.logo_url,
      })
    },
  })
}

export function useUpdateAdminPasswordMutation() {
  return useMutation({
    mutationFn: (payload: UpdatePasswordPayload) => updateAdminPassword(payload),
  })
}
