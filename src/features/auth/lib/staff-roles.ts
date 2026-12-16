import type { Role } from '@/features/auth/types/auth.types'

// Staff accounts sign in through their own dashboard, never the marketplace.
const STAFF_ROLES: Role[] = ['admin', 'moderator']

export function hasStaffRole(roles: readonly Role[] | undefined) {
  return Boolean(roles?.some((role) => STAFF_ROLES.includes(role)))
}
