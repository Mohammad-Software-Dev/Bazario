import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// A fake channel per name records bound handlers so the test can fire events.
const realtime = vi.hoisted(() => {
  const handlers = new Map<string, Map<string, () => void>>()

  return {
    handlers,
    connection: {
      subscribe: vi.fn((name: string) => {
        const channelHandlers = handlers.get(name) ?? new Map<string, () => void>()
        handlers.set(name, channelHandlers)

        return {
          bind: (event: string, handler: () => void) => channelHandlers.set(event, handler),
          unbind: (event: string) => channelHandlers.delete(event),
        }
      }),
      unsubscribe: vi.fn(),
      destroy: vi.fn(),
    },
  }
})

vi.mock('@/features/chat/lib/pusher-client', () => ({
  createRealtimeConnection: () => realtime.connection,
}))

import { useStaffConversationRealtime, useStaffUnreadRealtime } from '@/features/admin/hooks/use-staff-chat-realtime'

function setup() {
  const queryClient = new QueryClient()
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  return { invalidate, wrapper }
}

describe('staff chat realtime', () => {
  beforeEach(() => {
    realtime.handlers.clear()
    vi.clearAllMocks()
  })

  it('refreshes the unread badge when the backend reports a change', () => {
    const { invalidate, wrapper } = setup()
    const { unmount } = renderHook(() => useStaffUnreadRealtime(7), { wrapper })

    realtime.handlers.get('private-user.7')?.get('conversations.unread')?.()

    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['admin', 'chat', 'unread'] })
    unmount()
    expect(realtime.connection.unsubscribe).toHaveBeenCalledWith('private-user.7')
  })

  it('reloads a conversation when a message arrives', () => {
    const { invalidate, wrapper } = setup()
    renderHook(() => useStaffConversationRealtime([3, 5]), { wrapper })

    realtime.handlers.get('private-chat.5')?.get('message.sent')?.()

    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['admin', 'chat', 'messages', 5] })
    expect(realtime.connection.subscribe).toHaveBeenCalledWith('private-chat.3')
  })

  it('keeps its subscriptions when re-rendered with the same conversations', () => {
    const { wrapper } = setup()
    const { rerender } = renderHook(({ ids }) => useStaffConversationRealtime(ids), {
      wrapper,
      initialProps: { ids: [3, 5] },
    })

    rerender({ ids: [5, 3] })

    expect(realtime.connection.subscribe).toHaveBeenCalledTimes(2)
    expect(realtime.connection.unsubscribe).not.toHaveBeenCalled()
  })
})
