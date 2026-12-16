import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  getStaffConversationMessages,
  getStaffConversations,
  getStaffMembers,
  getStaffUnreadCount,
  markStaffConversationRead,
  sendStaffMessage,
  startStaffConversation,
} from '@/features/admin/api/staff-chat-api'

// Updates arrive live over Pusher (use-staff-chat-realtime). Polling stays
// as a slow fallback for when the realtime connection is unavailable.
const UNREAD_POLL_MS = 60_000
const CONVERSATIONS_POLL_MS = 60_000
const MESSAGES_POLL_MS = 30_000

export function useStaffMembersQuery() {
  return useQuery({
    queryKey: ['admin', 'staff'],
    queryFn: getStaffMembers,
  })
}

export function useStaffUnreadCountQuery(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'chat', 'unread'],
    queryFn: getStaffUnreadCount,
    enabled,
    refetchInterval: UNREAD_POLL_MS,
  })
}

export function useStaffConversationsQuery() {
  return useQuery({
    queryKey: ['admin', 'chat', 'conversations'],
    queryFn: getStaffConversations,
    refetchInterval: CONVERSATIONS_POLL_MS,
  })
}

export function useStaffConversationMessagesQuery(conversationId: number | null) {
  return useQuery({
    queryKey: ['admin', 'chat', 'messages', conversationId],
    queryFn: () => getStaffConversationMessages(conversationId as number),
    enabled: conversationId !== null,
    refetchInterval: MESSAGES_POLL_MS,
  })
}

export function useStartStaffConversationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: number) => startStaffConversation(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat', 'conversations'] })
    },
  })
}

export function useSendStaffMessageMutation(conversationId: number | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: string) => sendStaffMessage(conversationId as number, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat', 'messages', conversationId] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat', 'conversations'] })
    },
  })
}

export function useMarkStaffConversationReadMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (conversationId: number) => markStaffConversationRead(conversationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat', 'unread'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat', 'conversations'] })
    },
  })
}
