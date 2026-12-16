import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAdminSessionStore } from '@/features/admin/lib/admin-session'
import { StaffAreaContext, staffAreas } from '@/features/admin/lib/staff-area'
import { AdminChatPage } from '@/features/admin/pages/admin-chat-page'
import type { ChatConversationListItem } from '@/features/chat/types/chat.types'
import { renderWithProviders } from '@/test/render-with-providers'

const api = {
  getStaffMembers: vi.fn(),
  getStaffConversations: vi.fn(),
  getStaffConversationMessages: vi.fn(),
  startStaffConversation: vi.fn(),
  sendStaffMessage: vi.fn(),
  markStaffConversationRead: vi.fn(),
}

vi.mock('@/features/admin/api/staff-chat-api', () => ({
  getStaffMembers: () => api.getStaffMembers(),
  getStaffConversations: () => api.getStaffConversations(),
  getStaffConversationMessages: (id: number) => api.getStaffConversationMessages(id),
  startStaffConversation: (userId: number) => api.startStaffConversation(userId),
  sendStaffMessage: (id: number, body: string) => api.sendStaffMessage(id, body),
  markStaffConversationRead: (id: number) => api.markStaffConversationRead(id),
}))

vi.mock('@/features/admin/hooks/use-staff-chat-realtime', () => ({
  useStaffUnreadRealtime: () => {},
  useStaffConversationRealtime: () => {},
  disconnectStaffRealtime: () => {},
}))

const conversation: ChatConversationListItem = {
  id: 7,
  type: 'direct',
  last_message_at: '2026-12-16T09:00:00Z',
  unread_count: 1,
  peer: { id: 2, name: 'Mona Moderator', email: 'mona@example.com' },
  latest_message: null,
}

function renderChat(initialEntry: string) {
  return renderWithProviders(
    <StaffAreaContext.Provider value={staffAreas.admin}>
      <Routes>
        <Route path="/admin/chat" element={<AdminChatPage />} />
        <Route path="/admin/chat/:conversationId" element={<AdminChatPage />} />
      </Routes>
    </StaffAreaContext.Provider>,
    { initialEntries: [initialEntry] },
  )
}

describe('AdminChatPage', () => {
  beforeEach(() => {
    // jsdom has no layout, so the thread's scroll-to-bottom needs a stub.
    Element.prototype.scrollIntoView = vi.fn()
    Object.values(api).forEach((mock) => mock.mockReset())
    api.getStaffMembers.mockResolvedValue([
      {
        id: 2,
        name: 'Mona Moderator',
        email: 'mona@example.com',
        phone: null,
        logo_url: null,
        roles: ['moderator'],
        created_at: '2026-12-01T10:00:00Z',
      },
    ])
    api.getStaffConversations.mockResolvedValue([conversation])
    api.getStaffConversationMessages.mockResolvedValue([
      {
        id: 1,
        body: 'Kannst du die Anfrage prüfen?',
        sender: { id: 2, name: 'Mona Moderator' },
        delivered_at: null,
        read_at: null,
        created_at: '2026-12-16T09:00:00Z',
      },
    ])
    api.markStaffConversationRead.mockResolvedValue(undefined)
    useAdminSessionStore.getState().setSession({
      token: 'admin-token',
      user: { id: 1, name: 'Admin', email: 'admin@example.com', phone: null, age: null },
      roles: ['admin'],
    })
  })

  it('starts a conversation with a team member', async () => {
    const user = userEvent.setup()
    api.startStaffConversation.mockResolvedValue({ id: 7, type: 'direct', direct_key: '1:2' })

    renderChat('/admin/chat')

    await user.click(await screen.findByRole('button', { name: /Mona Moderator/ }))

    await waitFor(() => expect(api.startStaffConversation).toHaveBeenCalledWith(2))
    expect(await screen.findByText('Kannst du die Anfrage prüfen?')).toBeInTheDocument()
  })

  it('marks an open conversation read and sends a message', async () => {
    const user = userEvent.setup()
    api.sendStaffMessage.mockResolvedValue({})

    renderChat('/admin/chat/7')

    expect(await screen.findByText('Kannst du die Anfrage prüfen?')).toBeInTheDocument()
    await waitFor(() => expect(api.markStaffConversationRead).toHaveBeenCalledWith(7))

    await user.type(screen.getByRole('textbox'), 'Ja, mache ich')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    await waitFor(() => expect(api.sendStaffMessage).toHaveBeenCalledWith(7, 'Ja, mache ich'))
  })
})
