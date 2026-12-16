import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { StaffAreaContext, staffAreas, type StaffArea } from '@/features/admin/lib/staff-area'
import { AdminUsersPage } from '@/features/admin/pages/admin-users-page'
import type { AdminUserListItem } from '@/features/admin/types/admin.types'
import { renderWithProviders } from '@/test/render-with-providers'

const getAdminUsersMock = vi.fn()
const deleteAdminUserMock = vi.fn()
const updateAdminUserRoleMock = vi.fn()

vi.mock('@/features/admin/api/admin-api', () => ({
  getAdminUsers: (filters: unknown) => getAdminUsersMock(filters),
  deleteAdminUser: (userId: number) => deleteAdminUserMock(userId),
  updateAdminUserRole: (userId: number, role: string) => updateAdminUserRoleMock(userId, role),
}))

function renderUsersPage(area: StaffArea = 'admin') {
  return renderWithProviders(
    <StaffAreaContext.Provider value={staffAreas[area]}>
      <AdminUsersPage />
    </StaffAreaContext.Provider>,
  )
}

function buildUser(overrides: Partial<AdminUserListItem>): AdminUserListItem {
  return {
    id: 1,
    name: 'Lina Customer',
    email: 'lina@example.com',
    phone: null,
    logo_url: null,
    roles: ['customer'],
    created_at: '2026-12-01T10:00:00Z',
    ...overrides,
  }
}

function buildPage(users: AdminUserListItem[]) {
  return {
    current_page: 1,
    data: users,
    first_page_url: '',
    from: 1,
    last_page: 1,
    last_page_url: '',
    links: [],
    next_page_url: null,
    path: '',
    per_page: 20,
    prev_page_url: null,
    to: users.length,
    total: users.length,
  }
}

describe('AdminUsersPage', () => {
  beforeEach(() => {
    getAdminUsersMock.mockReset()
    deleteAdminUserMock.mockReset()
    updateAdminUserRoleMock.mockReset()
  })

  it('makes a user moderator after confirmation', async () => {
    const user = userEvent.setup()
    getAdminUsersMock.mockResolvedValue(buildPage([buildUser({})]))
    updateAdminUserRoleMock.mockResolvedValue(buildUser({ roles: ['moderator'] }))

    renderUsersPage()

    await user.selectOptions(await screen.findByLabelText('Change role of Lina Customer'), 'moderator')
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/Lina Customer becomes a moderator/)).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Change role' }))

    await waitFor(() => expect(updateAdminUserRoleMock).toHaveBeenCalledWith(1, 'moderator'))
  })

  it('shows moderators the list without delete or role controls', async () => {
    getAdminUsersMock.mockResolvedValue(buildPage([buildUser({})]))

    renderUsersPage('moderator')

    expect(await screen.findByText('Lina Customer')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Change role of Lina Customer')).not.toBeInTheDocument()
  })

  it('lists users and protects admin accounts from deletion', async () => {
    getAdminUsersMock.mockResolvedValue(
      buildPage([buildUser({}), buildUser({ id: 2, name: 'Root Admin', email: 'root@example.com', roles: ['admin'] })]),
    )

    renderUsersPage()

    expect(await screen.findByText('Lina Customer')).toBeInTheDocument()
    expect(screen.getByText('2 registered accounts.')).toBeInTheDocument()

    const deleteButtons = screen.getAllByRole('button', { name: 'Delete' })
    expect(deleteButtons[0]).toBeEnabled()
    expect(deleteButtons[1]).toBeDisabled()
  })

  it('deletes a user after confirmation', async () => {
    const user = userEvent.setup()
    getAdminUsersMock.mockResolvedValue(buildPage([buildUser({})]))
    deleteAdminUserMock.mockResolvedValue({ success: 1, message: 'User deleted successfully.' })

    renderUsersPage()

    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/Lina Customer is signed out of all devices/)).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(deleteAdminUserMock).toHaveBeenCalledWith(1))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('sends the search term to the api', async () => {
    const user = userEvent.setup()
    getAdminUsersMock.mockResolvedValue(buildPage([]))

    renderUsersPage()

    await user.type(await screen.findByRole('searchbox'), 'lina')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    await waitFor(() =>
      expect(getAdminUsersMock).toHaveBeenLastCalledWith({ page: 1, search: 'lina', role: '', status: '' }),
    )
    expect(await screen.findByText('No users match this search.')).toBeInTheDocument()
  })
})
