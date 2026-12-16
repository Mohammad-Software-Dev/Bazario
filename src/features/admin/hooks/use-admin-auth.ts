import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import { adminLogin, adminLogout, verifyStaffLogin } from '@/features/admin/api/admin-api'
import { disconnectStaffRealtime } from '@/features/admin/hooks/use-staff-chat-realtime'
import { useAdminSessionStore } from '@/features/admin/lib/admin-session'
import { staffAreas, type StaffArea } from '@/features/admin/lib/staff-area'
import type { LoginPayload, LoginResult } from '@/features/auth/types/auth.types'
import { useUiStore } from '@/stores/ui-store'

function useStartStaffSession() {
  const queryClient = useQueryClient()
  const setSession = useAdminSessionStore((state) => state.setSession)

  return (result: LoginResult) => {
    // Cached data may belong to the previous staff account.
    queryClient.removeQueries({ queryKey: ['admin'] })
    setSession({
      token: result.token,
      // The raw user carries role objects; keep the plain role names.
      user: { ...result.user, roles: result.roles },
      roles: result.roles,
    })
  }
}

// Resolves to the challenge when the emailed code is still needed, or to
// null once the session has started.
export function useAdminLoginMutation(area: StaffArea) {
  const startSession = useStartStaffSession()

  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const response = await adminLogin(payload, staffAreas[area].loginEndpoint)

      if ('two_factor_required' in response.result) {
        return response.result.challenge
      }

      startSession(response.result)

      return null
    },
  })
}

export function useVerifyStaffLoginMutation() {
  const startSession = useStartStaffSession()

  return useMutation({
    mutationFn: ({ challenge, code }: { challenge: string; code: string }) => verifyStaffLogin(challenge, code),
    onSuccess: (response) => startSession(response.result),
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
      disconnectStaffRealtime()
      queryClient.removeQueries({ queryKey: ['admin'] })
    },
  })
}
