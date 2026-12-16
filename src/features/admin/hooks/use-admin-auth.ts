import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import { adminLogin, adminLogout } from '@/features/admin/api/admin-api'
import { useAdminSessionStore } from '@/features/admin/lib/admin-session'
import { staffAreas, type StaffArea } from '@/features/admin/lib/staff-area'
import type { LoginPayload } from '@/features/auth/types/auth.types'
import { useUiStore } from '@/stores/ui-store'

export function useAdminLoginMutation(area: StaffArea) {
  const queryClient = useQueryClient()
  const setSession = useAdminSessionStore((state) => state.setSession)

  return useMutation({
    mutationFn: (payload: LoginPayload) => adminLogin(payload, staffAreas[area].loginEndpoint),
    onSuccess: (response) => {
      // Cached data may belong to the previous staff account.
      queryClient.removeQueries({ queryKey: ['admin'] })
      setSession({
        token: response.result.token,
        // The raw user carries role objects; keep the plain role names.
        user: { ...response.result.user, roles: response.result.roles },
        roles: response.result.roles,
      })
    },
  })
}

export function useAdminLogoutMutation() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const clearSession = useAdminSessionStore((state) => state.clearSession)
  const openLoginDialog = useUiStore((state) => state.openLoginDialog)

  return useMutation({
    mutationFn: adminLogout,
    // The local session ends even when the server call fails, so the admin
    // is never stuck signed in.
    onSettled: () => {
      navigate('/', { replace: true })
      openLoginDialog()
      clearSession()
      queryClient.removeQueries({ queryKey: ['admin'] })
    },
  })
}
