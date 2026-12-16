import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { PaginationControls } from '@/components/shared/pagination-controls'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { AdminAvatar } from '@/features/admin/components/admin-avatar'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { adminSelectClassName, StatusPill } from '@/features/admin/components/admin-filters'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { ReasonDialog } from '@/features/admin/components/reason-dialog'
import {
  useAdminUsersQuery,
  useDeleteAdminUserMutation,
  useUpdateAdminUserRoleMutation,
} from '@/features/admin/hooks/use-admin-users'
import { useSuspendUserMutation } from '@/features/admin/hooks/use-admin-operations'
import { useAdminSessionStore } from '@/features/admin/lib/admin-session'
import { parsePageParam } from '@/features/admin/lib/parse-page-param'
import { useStaffArea } from '@/features/admin/lib/staff-area'
import type { AdminUserListItem, StaffRoleChoice } from '@/features/admin/types/admin.types'
import type { Role } from '@/features/auth/types/auth.types'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { formatDateTime } from '@/lib/i18n/format'

const roleOptions: Role[] = ['customer', 'seller', 'service_provider', 'moderator', 'admin']
const staffRoleChoices: StaffRoleChoice[] = ['user', 'moderator', 'admin']

type UserStatus = 'active' | 'suspended' | ''

function parseStatusParam(value: string | null): UserStatus {
  return value === 'active' || value === 'suspended' ? value : ''
}

function parseRoleParam(value: string | null): Role | '' {
  return roleOptions.find((role) => role === value) ?? ''
}

function currentStaffRole(user: AdminUserListItem): StaffRoleChoice {
  if (user.roles.includes('admin')) return 'admin'
  if (user.roles.includes('moderator')) return 'moderator'

  return 'user'
}

interface PendingRoleChange {
  user: AdminUserListItem
  role: StaffRoleChoice
}

interface UserRowProps {
  user: AdminUserListItem
  canManage: boolean
  isSelf: boolean
  onDelete: (user: AdminUserListItem) => void
  onRoleChange: (change: PendingRoleChange) => void
  onSuspendToggle: (user: AdminUserListItem) => void
}

function UserRow({ user, canManage, isSelf, onDelete, onRoleChange, onSuspendToggle }: UserRowProps) {
  const { t } = useTranslation()
  const isAdmin = user.roles.includes('admin')
  const isStaff = isAdmin || user.roles.includes('moderator')
  const staffRole = currentStaffRole(user)

  return (
    <Card className="rounded-2xl border-border/70 shadow-sm">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <AdminAvatar name={user.name} logoUrl={user.logo_url} className="size-10" />

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold text-foreground">{user.name}</p>
            {user.roles.map((role) => (
              <span
                key={role}
                className={
                  role === 'admin' || role === 'moderator'
                    ? 'rounded-full bg-primary/12 px-2 py-0.5 text-xs font-medium text-primary'
                    : 'rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground'
                }
              >
                {t(`admin.users.roles.${role}`)}
              </span>
            ))}
            {isSelf ? <span className="text-xs text-muted-foreground">{t('admin.users.you')}</span> : null}
            {user.suspended_at ? <StatusPill tone="danger">{t('admin.users.suspended')}</StatusPill> : null}
          </div>
          <p className="truncate text-sm text-muted-foreground">
            {user.email}
            {user.phone ? ` · ${user.phone}` : ''}
          </p>
          <p className="text-xs text-muted-foreground">
            {t('admin.users.registeredOn', { date: formatDateTime(user.created_at, { dateStyle: 'medium' }) })}
          </p>
          {user.suspension_reason ? (
            <p className="text-xs text-destructive">
              {t('admin.users.suspensionReason', { reason: user.suspension_reason })}
            </p>
          ) : null}
        </div>

        {canManage ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={staffRole}
              onChange={(event) => onRoleChange({ user, role: event.target.value as StaffRoleChoice })}
              disabled={isSelf}
              title={isSelf ? t('admin.users.ownRoleLocked') : undefined}
              aria-label={t('admin.users.changeRole', { name: user.name })}
              className="h-7 rounded-lg border border-input bg-background px-2 text-sm text-foreground disabled:opacity-50"
            >
              {staffRoleChoices.map((choice) => (
                <option key={choice} value={choice}>
                  {t(`admin.users.staffRoles.${choice}`)}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onSuspendToggle(user)}
              disabled={isStaff}
              title={isStaff ? t('admin.users.staffNotSuspendable') : undefined}
            >
              {user.suspended_at ? t('admin.users.unsuspend') : t('admin.users.suspend')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="text-destructive"
              onClick={() => onDelete(user)}
              disabled={isAdmin}
              title={isAdmin ? t('admin.users.adminProtected') : undefined}
            >
              {t('admin.users.delete')}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function AdminUsersPage() {
  const { t } = useTranslation()
  const { canManageUsers } = useStaffArea()
  const sessionUserId = useAdminSessionStore((state) => state.session?.user.id)
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePageParam(searchParams.get('page'))
  const search = searchParams.get('search') ?? ''
  const role = parseRoleParam(searchParams.get('role'))
  const status = parseStatusParam(searchParams.get('status'))
  const [searchInput, setSearchInput] = useState(search)
  const [userToDelete, setUserToDelete] = useState<AdminUserListItem | null>(null)
  const [pendingRoleChange, setPendingRoleChange] = useState<PendingRoleChange | null>(null)
  const [userToSuspend, setUserToSuspend] = useState<AdminUserListItem | null>(null)
  const usersQuery = useAdminUsersQuery({ page, search, role, status })
  const suspendMutation = useSuspendUserMutation()
  const deleteMutation = useDeleteAdminUserMutation()
  const roleMutation = useUpdateAdminUserRoleMutation()
  const users = usersQuery.data?.data ?? []

  function updateParams(next: { page?: number; search?: string; role?: Role | ''; status?: UserStatus }) {
    const nextSearch = next.search ?? search
    const nextRole = next.role ?? role
    const nextStatus = next.status ?? status
    const nextPage = next.page ?? 1
    const params = new URLSearchParams()

    if (nextSearch) params.set('search', nextSearch)
    if (nextRole) params.set('role', nextRole)
    if (nextStatus) params.set('status', nextStatus)
    if (nextPage > 1) params.set('page', String(nextPage))

    setSearchParams(params)
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    updateParams({ search: searchInput.trim() })
  }

  async function handleConfirmDelete() {
    if (!userToDelete) {
      return
    }

    try {
      await deleteMutation.mutateAsync(userToDelete.id)
      setUserToDelete(null)

      // Step back when the last user on a later page was removed.
      if (users.length === 1 && page > 1) {
        updateParams({ page: page - 1 })
      }
    } catch {
      // The error is rendered inside the dialog description below.
    }
  }

  async function handleConfirmRoleChange() {
    if (!pendingRoleChange) {
      return
    }

    try {
      await roleMutation.mutateAsync({ userId: pendingRoleChange.user.id, role: pendingRoleChange.role })
      setPendingRoleChange(null)
    } catch {
      // The error is rendered inside the dialog description below.
    }
  }

  return (
    <div>
      <AdminPageHeader
        title={t('admin.users.title')}
        description={
          usersQuery.data
            ? t('admin.users.descriptionWithCount', { count: usersQuery.data.total })
            : t('admin.users.description')
        }
      />

      <form className="mb-6 flex flex-col gap-2 sm:flex-row" onSubmit={handleSearchSubmit} role="search">
        <Input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder={t('admin.users.searchPlaceholder')}
          aria-label={t('admin.users.searchPlaceholder')}
          className="sm:max-w-sm"
        />
        <select
          value={role}
          onChange={(event) => updateParams({ role: parseRoleParam(event.target.value) })}
          aria-label={t('admin.users.roleFilter')}
          className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground"
        >
          <option value="">{t('admin.users.allRoles')}</option>
          {roleOptions.map((option) => (
            <option key={option} value={option}>
              {t(`admin.users.roles.${option}`)}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(event) => updateParams({ status: parseStatusParam(event.target.value) })}
          aria-label={t('admin.users.statusFilter')}
          className={adminSelectClassName}
        >
          <option value="">{t('admin.users.allStatuses')}</option>
          <option value="active">{t('admin.users.active')}</option>
          <option value="suspended">{t('admin.users.suspended')}</option>
        </select>
        <Button type="submit" variant="secondary">
          {t('admin.users.search')}
        </Button>
      </form>

      <AdminQueryState
        isLoading={usersQuery.isLoading}
        error={usersQuery.error}
        isEmpty={users.length === 0}
        emptyText={search || role ? t('admin.users.noMatches') : t('admin.users.empty')}
      />

      {users.length ? (
        <div className={usersQuery.isPlaceholderData ? 'space-y-3 opacity-60' : 'space-y-3'}>
          {users.map((user) => (
            <UserRow
              key={user.id}
              user={user}
              canManage={canManageUsers}
              isSelf={user.id === sessionUserId}
              onDelete={(selected) => {
                deleteMutation.reset()
                setUserToDelete(selected)
              }}
              onRoleChange={(change) => {
                roleMutation.reset()
                setPendingRoleChange(change)
              }}
              onSuspendToggle={(selected) => {
                suspendMutation.reset()

                if (selected.suspended_at) {
                  suspendMutation.mutate({ userId: selected.id, suspend: false })
                } else {
                  setUserToSuspend(selected)
                }
              }}
            />
          ))}
          <PaginationControls
            currentPage={usersQuery.data?.current_page ?? 1}
            lastPage={usersQuery.data?.last_page ?? 1}
            onPageChange={(nextPage) => updateParams({ page: nextPage })}
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={userToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setUserToDelete(null)
        }}
        title={t('admin.users.deleteTitle')}
        description={
          deleteMutation.isError
            ? getApiErrorMessage(deleteMutation.error, t('admin.users.deleteError'))
            : t('admin.users.deleteDescription', { name: userToDelete?.name ?? '' })
        }
        confirmLabel={t('admin.users.delete')}
        onConfirm={handleConfirmDelete}
        isPending={deleteMutation.isPending}
        variant="destructive"
      />

      <ConfirmDialog
        open={pendingRoleChange !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRoleChange(null)
        }}
        title={t('admin.users.roleChangeTitle')}
        description={
          roleMutation.isError
            ? getApiErrorMessage(roleMutation.error, t('admin.users.roleChangeError'))
            : t(`admin.users.roleChangeDescription.${pendingRoleChange?.role ?? 'user'}`, {
                name: pendingRoleChange?.user.name ?? '',
              })
        }
        confirmLabel={t('admin.users.roleChangeConfirm')}
        onConfirm={handleConfirmRoleChange}
        isPending={roleMutation.isPending}
      />

      {suspendMutation.isError && !userToSuspend ? (
        <p className="mt-4 text-sm text-destructive">
          {getApiErrorMessage(suspendMutation.error, t('admin.review.error'))}
        </p>
      ) : null}

      <ReasonDialog
        open={userToSuspend !== null}
        onOpenChange={(open) => {
          if (!open) setUserToSuspend(null)
        }}
        title={t('admin.users.suspendTitle')}
        description={t('admin.users.suspendDescription', { name: userToSuspend?.name ?? '' })}
        confirmLabel={t('admin.users.suspend')}
        onConfirm={async (reason) => {
          if (!userToSuspend) return

          try {
            await suspendMutation.mutateAsync({ userId: userToSuspend.id, suspend: true, reason })
            setUserToSuspend(null)
          } catch {
            // The error is rendered inside the dialog.
          }
        }}
        isPending={suspendMutation.isPending}
        errorMessage={
          suspendMutation.isError && userToSuspend
            ? getApiErrorMessage(suspendMutation.error, t('admin.review.error'))
            : null
        }
      />
    </div>
  )
}
