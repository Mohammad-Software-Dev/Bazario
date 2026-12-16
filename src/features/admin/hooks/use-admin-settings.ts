import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getPlatformSettings, updatePlatformSettings } from '@/features/admin/api/admin-api'
import type { PlatformSettings } from '@/features/admin/types/admin.types'

export function useAdminSettingsQuery() {
  return useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: getPlatformSettings,
  })
}

export function useUpdateAdminSettingsMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: PlatformSettings) => updatePlatformSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] })
    },
  })
}
