import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { getAdminToken } from '@/features/admin/lib/admin-session'
import { createRealtimeConnection } from '@/features/chat/lib/pusher-client'

const staffConnection = createRealtimeConnection(getAdminToken)

// The staff session ended: drop the connection that was authorized with it.
export function disconnectStaffRealtime() {
  staffConnection.destroy()
}

// Refreshes the unread badge as soon as the backend reports a change.
export function useStaffUnreadRealtime(userId: number | null) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (userId === null) return

    const channelName = `private-user.${userId}`
    const channel = staffConnection.subscribe(channelName)

    if (!channel) return

    function handleUnreadUpdated() {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat', 'unread'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat', 'conversations'] })
    }

    channel.bind('conversations.unread', handleUnreadUpdated)

    return () => {
      channel.unbind('conversations.unread', handleUnreadUpdated)
      staffConnection.unsubscribe(channelName)
    }
  }, [queryClient, userId])
}

// Reloads a conversation's messages the moment one is sent, delivered, or read.
export function useStaffConversationRealtime(conversationIds: number[]) {
  const queryClient = useQueryClient()
  // A stable key, so re-renders with the same conversations keep the subscriptions.
  const idsKey = [...conversationIds].sort((a, b) => a - b).join(',')

  useEffect(() => {
    const ids = idsKey ? idsKey.split(',').map(Number) : []
    const subscriptions = ids.flatMap((conversationId) => {
      const channelName = `private-chat.${conversationId}`
      const channel = staffConnection.subscribe(channelName)

      if (!channel) return []

      function handleChange() {
        queryClient.invalidateQueries({ queryKey: ['admin', 'chat', 'messages', conversationId] })
        queryClient.invalidateQueries({ queryKey: ['admin', 'chat', 'conversations'] })
      }

      channel.bind('message.sent', handleChange)
      channel.bind('message.read', handleChange)

      return [
        () => {
          channel.unbind('message.sent', handleChange)
          channel.unbind('message.read', handleChange)
          staffConnection.unsubscribe(channelName)
        },
      ]
    })

    return () => subscriptions.forEach((unsubscribe) => unsubscribe())
  }, [idsKey, queryClient])
}
