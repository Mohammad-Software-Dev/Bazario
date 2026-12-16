import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AdminLayout } from '@/features/admin/components/admin-layout'
import { useAdminSessionStore } from '@/features/admin/lib/admin-session'
import type { Role } from '@/features/auth/types/auth.types'
import { renderWithProviders } from '@/test/render-with-providers'
import { useUiStore } from '@/stores/ui-store'

const adminLogoutMock = vi.fn()
const getStaffUnreadCountMock = vi.fn()

vi.mock('@/features/admin/api/admin-api', () => ({
  adminLogout: () => adminLogoutMock(),
  getAdminProfile: () => new Promise(() => {}),
}))

vi.mock('@/features/admin/api/staff-chat-api', () => ({
  getStaffUnreadCount: () => getStaffUnreadCountMock(),
}))

vi.mock('@/features/admin/hooks/use-staff-chat-realtime', () => ({
  useStaffUnreadRealtime: () => {},
  useStaffConversationRealtime: () => {},
  disconnectStaffRealtime: () => {},
}))

function renderAdminArea(initialEntry = '/admin') {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<p>Marketplace home</p>} />
      <Route path="/admin/login" element={<p>Admin login</p>} />
      <Route path="/moderator/login" element={<p>Moderator login</p>} />
      <Route path="/admin" element={<AdminLayout area="admin" />}>
        <Route index element={<p>Admin overview</p>} />
      </Route>
      <Route path="/moderator" element={<AdminLayout area="moderator" />}>
        <Route index element={<p>Moderator overview</p>} />
      </Route>
    </Routes>,
    { initialEntries: [initialEntry] },
  )
}

function signInAs(role: Role) {
  useAdminSessionStore.getState().setSession({
    token: `${role}-token`,
    user: { id: 1, name: 'Admin', email: 'admin@example.com', phone: null, age: null },
    roles: [role],
  })
}

describe('AdminLayout', () => {
  beforeEach(() => {
    adminLogoutMock.mockReset()
    getStaffUnreadCountMock.mockReset()
    getStaffUnreadCountMock.mockResolvedValue(0)
    useUiStore.setState({ isLoginDialogOpen: false })
    signInAs('admin')
  })

  it('links the chat button to the team chat and shows unread conversations', async () => {
    getStaffUnreadCountMock.mockResolvedValue(2)
    signInAs('moderator')
    renderAdminArea('/moderator')

    const chatLink = await screen.findByRole(
      'link',
      { name: 'Open team chat, 2 unread conversations' },
      // The full suite runs files in parallel, which slows jsdom down.
      { timeout: 5000 },
    )
    expect(chatLink).toHaveAttribute('href', '/moderator/chat')
    expect(chatLink).toHaveTextContent('2')
  })

  it('shows the moderator area to a moderator with moderator links', () => {
    signInAs('moderator')
    renderAdminArea('/moderator')

    expect(screen.getByText('Moderator overview')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/moderator/users')
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()
  })

  it('shows the settings link to admins', () => {
    renderAdminArea('/admin')

    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/admin/settings')
  })

  it('sends an admin session to the moderator login inside the moderator area', () => {
    renderAdminArea('/moderator')

    expect(screen.getByText('Moderator login')).toBeInTheDocument()
  })

  it('sends a moderator session to the admin login inside the admin area', () => {
    signInAs('moderator')
    renderAdminArea('/admin')

    expect(screen.getByText('Admin login')).toBeInTheDocument()
  })

  it('links the account name to the admin profile', () => {
    renderAdminArea()

    expect(screen.getByRole('link', { name: /Admin$/ })).toHaveAttribute('href', '/admin/profile')
  })

  it('returns to the marketplace login dialog after logout', async () => {
    const user = userEvent.setup()
    adminLogoutMock.mockResolvedValue(undefined)

    renderAdminArea()
    await user.click(screen.getByRole('button', { name: 'Logout' }))

    expect(await screen.findByText('Marketplace home')).toBeInTheDocument()
    expect(useUiStore.getState().isLoginDialogOpen).toBe(true)
    expect(useAdminSessionStore.getState().session).toBeNull()
  })

  it('still signs out locally when the logout request fails', async () => {
    const user = userEvent.setup()
    adminLogoutMock.mockRejectedValue(new Error('Network unavailable'))

    renderAdminArea()
    await user.click(screen.getByRole('button', { name: 'Logout' }))

    await waitFor(() => expect(useAdminSessionStore.getState().session).toBeNull())
    expect(screen.getByText('Marketplace home')).toBeInTheDocument()
    expect(useUiStore.getState().isLoginDialogOpen).toBe(true)
  })
})
