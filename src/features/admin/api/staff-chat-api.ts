import type { ApiSuccessResponse } from '@/lib/api/api-error'

import { adminEndpoints } from '@/features/admin/api/admin-endpoints'
import { adminHttpClient } from '@/features/admin/api/admin-http-client'
import type { AdminUserListItem } from '@/features/admin/types/admin.types'
import { chatEndpoints } from '@/features/chat/api/chat-endpoints'
import type {
  ChatConversationListResponse,
  ChatMessagesResponse,
  ChatUnreadCountResponse,
  SendMessageResult,
  StartDirectConversationResult,
} from '@/features/chat/types/chat.types'

// The staff chat talks to the regular chat endpoints, signed in with the
// staff token instead of the marketplace one.

export async function getStaffMembers() {
  const response = await adminHttpClient.get<ApiSuccessResponse<AdminUserListItem[]>>(adminEndpoints.staff)

  return response.data.result
}

export async function getStaffUnreadCount() {
  const response = await adminHttpClient.get<ChatUnreadCountResponse>(chatEndpoints.unreadCount)

  return response.data.result.total
}

export async function getStaffConversations() {
  const response = await adminHttpClient.get<ChatConversationListResponse>(chatEndpoints.conversations, {
    params: { per_page: 50 },
  })

  return response.data.result.data
}

export async function startStaffConversation(userId: number) {
  const response = await adminHttpClient.post<StartDirectConversationResult>(chatEndpoints.directConversation, {
    user_id: userId,
  })

  return response.data.conversation
}

// Messages are paginated oldest first, so the newest ones sit on the last page.
export async function getStaffConversationMessages(conversationId: number) {
  const firstPage = await adminHttpClient.get<ChatMessagesResponse>(chatEndpoints.messages(conversationId))
  const lastPage = firstPage.data.result.last_page

  if (lastPage <= 1) {
    return firstPage.data.result.data
  }

  const latestPage = await adminHttpClient.get<ChatMessagesResponse>(chatEndpoints.messages(conversationId), {
    params: { page: lastPage },
  })

  return latestPage.data.result.data
}

export async function sendStaffMessage(conversationId: number, body: string) {
  const response = await adminHttpClient.post<SendMessageResult>(chatEndpoints.messages(conversationId), { body })

  return response.data.message
}

export async function markStaffConversationRead(conversationId: number) {
  await adminHttpClient.post(chatEndpoints.markConversationRead(conversationId))
}
