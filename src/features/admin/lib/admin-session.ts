import { create } from 'zustand'

import type { Role, User } from '@/features/auth/types/auth.types'

// The staff dashboard (admins and moderators) keeps its own session. The
// marketplace signs staff out on purpose, so sharing one token would log
// them out of either side.
const ADMIN_SESSION_STORAGE_KEY = 'bazario.admin.session'

export interface AdminSession {
  token: string
  user: User & { logo_url?: string | null }
  roles: Role[]
}

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function readStoredAdminSession(): AdminSession | null {
  if (!canUseStorage()) {
    return null
  }

  const rawSession = window.localStorage.getItem(ADMIN_SESSION_STORAGE_KEY)

  if (!rawSession) {
    return null
  }

  try {
    const session = JSON.parse(rawSession) as Partial<AdminSession>

    // Sessions saved before roles were stored cannot tell admin from
    // moderator, so they sign in again.
    if (!session.token || !session.user || !Array.isArray(session.roles)) {
      window.localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY)
      return null
    }

    return session as AdminSession
  } catch {
    window.localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY)
    return null
  }
}

interface AdminSessionState {
  session: AdminSession | null
  setSession: (session: AdminSession) => void
  updateUser: (user: Partial<AdminSession['user']>) => void
  clearSession: () => void
}

export const useAdminSessionStore = create<AdminSessionState>((set, get) => ({
  session: readStoredAdminSession(),
  setSession: (session) => {
    if (canUseStorage()) {
      window.localStorage.setItem(ADMIN_SESSION_STORAGE_KEY, JSON.stringify(session))
    }

    set({ session })
  },
  // Keeps the header in sync after the admin edits their profile.
  updateUser: (user) => {
    const session = get().session

    if (!session) {
      return
    }

    get().setSession({ ...session, user: { ...session.user, ...user } })
  },
  clearSession: () => {
    if (canUseStorage()) {
      window.localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY)
    }

    set({ session: null })
  },
}))

export function getAdminToken() {
  return useAdminSessionStore.getState().session?.token ?? null
}
