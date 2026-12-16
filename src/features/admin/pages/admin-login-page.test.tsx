import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAdminSessionStore } from '@/features/admin/lib/admin-session'
import { AdminLoginPage } from '@/features/admin/pages/admin-login-page'
import { renderWithProviders } from '@/test/render-with-providers'

const api = vi.hoisted(() => ({
  adminLogin: vi.fn(),
  verifyStaffLogin: vi.fn(),
  adminLogout: vi.fn(),
}))

vi.mock('@/features/admin/api/admin-api', () => api)

vi.mock('@/features/admin/hooks/use-staff-chat-realtime', () => ({
  useStaffUnreadRealtime: () => {},
  useStaffConversationRealtime: () => {},
  disconnectStaffRealtime: () => {},
}))

const session = {
  token: 'staff-token',
  user: { id: 1, name: 'Admin', email: 'admin@example.com', phone: null, age: null },
  roles: ['admin'],
}

function renderLogin() {
  return renderWithProviders(
    <Routes>
      <Route path="/admin/login" element={<AdminLoginPage area="admin" />} />
      <Route path="/admin" element={<p>Admin overview</p>} />
    </Routes>,
    { initialEntries: ['/admin/login'] },
  )
}

async function submitCredentials() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Email'), 'admin@example.com')
  await user.type(screen.getByLabelText('Password'), 'secret123')
  await user.click(screen.getByRole('button', { name: 'Login' }))

  return user
}

describe('AdminLoginPage', () => {
  beforeEach(() => {
    Object.values(api).forEach((mock) => mock.mockReset())
    useAdminSessionStore.getState().clearSession()
  })

  it('asks for the emailed code before starting the session', async () => {
    api.adminLogin.mockResolvedValue({ success: 1, message: '', result: { two_factor_required: true, challenge: 'abc' } })
    api.verifyStaffLogin.mockResolvedValue({ success: 1, message: '', result: session })

    renderLogin()
    const user = await submitCredentials()

    expect(await screen.findByText('We sent a six-digit sign-in code to admin@example.com.')).toBeInTheDocument()
    expect(useAdminSessionStore.getState().session).toBeNull()

    await user.type(screen.getByLabelText('Sign-in code'), '123456')
    await user.click(screen.getByRole('button', { name: 'Confirm and sign in' }))

    await waitFor(() => expect(api.verifyStaffLogin).toHaveBeenCalledWith('abc', '123456'))
    expect(await screen.findByText('Admin overview')).toBeInTheDocument()
    expect(useAdminSessionStore.getState().session?.token).toBe('staff-token')
  })

  it('signs in directly when two-factor sign-in is off', async () => {
    api.adminLogin.mockResolvedValue({ success: 1, message: '', result: session })

    renderLogin()
    await submitCredentials()

    expect(await screen.findByText('Admin overview')).toBeInTheDocument()
    expect(api.verifyStaffLogin).not.toHaveBeenCalled()
  })

  it('links to the password reset', () => {
    renderLogin()

    expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute('href', '/forgot-password')
  })
})
