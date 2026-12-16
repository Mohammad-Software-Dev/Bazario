import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AdminAvatar } from '@/features/admin/components/admin-avatar'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import {
  useMarkStaffConversationReadMutation,
  useSendStaffMessageMutation,
  useStaffConversationMessagesQuery,
  useStaffConversationsQuery,
  useStaffMembersQuery,
  useStartStaffConversationMutation,
} from '@/features/admin/hooks/use-staff-chat'
import { useStaffConversationRealtime } from '@/features/admin/hooks/use-staff-chat-realtime'
import { useAdminSessionStore } from '@/features/admin/lib/admin-session'
import { useStaffArea } from '@/features/admin/lib/staff-area'
import { ChatConversationList } from '@/features/chat/components/chat-conversation-list'
import { ChatThread } from '@/features/chat/components/chat-thread'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { cn } from '@/lib/utils'

function parseConversationId(value: string | undefined) {
  const id = Number(value)

  return Number.isInteger(id) && id > 0 ? id : null
}

function StaffMemberList() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { basePath } = useStaffArea()
  const staffQuery = useStaffMembersQuery()
  const startMutation = useStartStaffConversationMutation()
  const staff = staffQuery.data ?? []

  async function handleStart(userId: number) {
    try {
      const conversation = await startMutation.mutateAsync(userId)
      navigate(`${basePath}/chat/${conversation.id}`)
    } catch {
      // The error is rendered from the mutation state below.
    }
  }

  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader>
        <CardTitle>{t('admin.chat.team')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 p-2">
        {staffQuery.isLoading ? (
          <p className="px-2 py-3 text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : staff.length ? (
          staff.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => handleStart(member.id)}
              disabled={startMutation.isPending}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-start transition-colors hover:bg-muted disabled:cursor-wait"
            >
              <AdminAvatar name={member.name} logoUrl={member.logo_url} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">{member.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {member.roles
                    .filter((role) => role === 'admin' || role === 'moderator')
                    .map((role) => t(`admin.users.roles.${role}`))
                    .join(', ')}
                </span>
              </span>
            </button>
          ))
        ) : (
          <p className="px-2 py-3 text-sm text-muted-foreground">{t('admin.chat.noTeam')}</p>
        )}
        {startMutation.isError ? (
          <p className="px-2 text-sm text-destructive">
            {getApiErrorMessage(startMutation.error, t('admin.chat.startError'))}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function AdminChatPage() {
  const { t } = useTranslation()
  const { basePath } = useStaffArea()
  const params = useParams()
  const activeConversationId = parseConversationId(params.conversationId)
  const currentUserId = useAdminSessionStore((state) => state.session?.user.id ?? null)
  const [messageBody, setMessageBody] = useState('')
  const conversationsQuery = useStaffConversationsQuery()
  const messagesQuery = useStaffConversationMessagesQuery(activeConversationId)
  const sendMutation = useSendStaffMessageMutation(activeConversationId)
  const markReadMutation = useMarkStaffConversationReadMutation()
  const { mutate: markRead } = markReadMutation
  const conversations = conversationsQuery.data ?? []
  const activeConversation = conversations.find((conversation) => conversation.id === activeConversationId) ?? null
  const activeUnreadCount = activeConversation?.unread_count ?? 0
  useStaffConversationRealtime(conversations.map((conversation) => conversation.id))

  // Opening a conversation, or receiving a message while it is open, marks
  // it read so the header badge clears.
  useEffect(() => {
    if (activeConversationId !== null && activeUnreadCount > 0) {
      markRead(activeConversationId)
    }
  }, [activeConversationId, activeUnreadCount, markRead])

  async function handleSendMessage() {
    const body = messageBody.trim()

    if (!body || activeConversationId === null) {
      return
    }

    try {
      await sendMutation.mutateAsync(body)
      setMessageBody('')
    } catch {
      // The error is rendered in the thread below.
    }
  }

  const threadError = messagesQuery.isError
    ? getApiErrorMessage(messagesQuery.error, t('chat.loadMessagesError'))
    : sendMutation.isError
      ? getApiErrorMessage(sendMutation.error, t('admin.chat.sendError'))
      : null

  return (
    <div>
      <AdminPageHeader title={t('admin.chat.title')} description={t('admin.chat.description')} />

      <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
        {/* On small screens the open conversation takes the whole width. */}
        <div className={cn('space-y-4', activeConversationId !== null && 'hidden lg:block')}>
          <StaffMemberList />
          <ChatConversationList
            conversations={conversations}
            activeConversationId={activeConversationId}
            getConversationHref={(conversationId) => `${basePath}/chat/${conversationId}`}
            emptyText={t('admin.chat.noConversations')}
          />
        </div>

        <div className={cn(activeConversationId === null && 'hidden lg:block')}>
          <ChatThread
            conversation={activeConversation}
            messages={messagesQuery.data ?? []}
            currentUserId={currentUserId}
            messageBody={messageBody}
            onMessageBodyChange={setMessageBody}
            onSendMessage={handleSendMessage}
            isLoading={messagesQuery.isLoading}
            isSending={sendMutation.isPending}
            errorMessage={threadError}
            backHref={`${basePath}/chat`}
            showBackButton={activeConversationId !== null}
          />
        </div>
      </div>
    </div>
  )
}
