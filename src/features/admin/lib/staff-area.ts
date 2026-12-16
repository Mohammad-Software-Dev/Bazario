import { createContext, useContext } from 'react'

import type { Role } from '@/features/auth/types/auth.types'

// Admins and moderators share one dashboard. The area decides the URL, the
// login endpoint, and which account-management actions are offered.
export type StaffArea = 'admin' | 'moderator'

export interface StaffAreaConfig {
  area: StaffArea
  basePath: string
  role: Role
  loginEndpoint: string
  canManageUsers: boolean
}

export const staffAreas: Record<StaffArea, StaffAreaConfig> = {
  admin: {
    area: 'admin',
    basePath: '/admin',
    role: 'admin',
    loginEndpoint: '/api/admin/login',
    canManageUsers: true,
  },
  moderator: {
    area: 'moderator',
    basePath: '/moderator',
    role: 'moderator',
    loginEndpoint: '/api/moderator/login',
    canManageUsers: false,
  },
}

export const StaffAreaContext = createContext<StaffAreaConfig>(staffAreas.admin)

export function useStaffArea() {
  return useContext(StaffAreaContext)
}
