import { MessageCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate, NavLink, Outlet } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { AdminAvatar } from '@/features/admin/components/admin-avatar'
import { useAdminLogoutMutation } from '@/features/admin/hooks/use-admin-auth'
import { useAdminProfileQuery } from '@/features/admin/hooks/use-admin-profile'
import { useStaffUnreadCountQuery } from '@/features/admin/hooks/use-staff-chat'
import { useStaffUnreadRealtime } from '@/features/admin/hooks/use-staff-chat-realtime'
import { useAdminSessionStore } from '@/features/admin/lib/admin-session'
import { StaffAreaContext, staffAreas, useStaffArea, type StaffArea } from '@/features/admin/lib/staff-area'
import type { AppLanguage } from '@/lib/i18n/types'
import { useAppLanguage } from '@/lib/i18n/use-app-language'
import { cn } from '@/lib/utils'

const navigationItems = [
  { path: '', labelKey: 'admin.nav.overview', end: true },
  { path: '/users', labelKey: 'admin.nav.users', end: false },
  { path: '/upgrade-requests', labelKey: 'admin.nav.upgradeRequests', end: false },
  { path: '/shops', labelKey: 'admin.nav.shops', end: false },
  { path: '/catalog', labelKey: 'admin.nav.catalog', end: false },
  { path: '/categories', labelKey: 'admin.nav.categories', end: false },
  { path: '/reports', labelKey: 'admin.nav.reports', end: false },
  { path: '/reviews', labelKey: 'admin.nav.reviews', end: false },
  { path: '/announcements', labelKey: 'admin.nav.announcements', end: false },
  { path: '/ads', labelKey: 'admin.nav.ads', end: false },
  { path: '/orders', labelKey: 'admin.nav.orders', end: false },
  { path: '/bookings', labelKey: 'admin.nav.bookings', end: false },
  { path: '/payouts', labelKey: 'admin.nav.payouts', end: false },
  { path: '/settings', labelKey: 'admin.nav.settings', end: false, adminOnly: true },
  { path: '/audit-log', labelKey: 'admin.nav.auditLog', end: false, adminOnly: true },
  { path: '/webhooks', labelKey: 'admin.nav.webhooks', end: false, adminOnly: true },
] as const

const languageOptions: AppLanguage[] = ['de', 'en', 'ar']

export function AdminLayout({ area }: { area: StaffArea }) {
  const config = staffAreas[area]

  return (
    <StaffAreaContext.Provider value={config}>
      <StaffAreaShell />
    </StaffAreaContext.Provider>
  )
}

function StaffAreaShell() {
  const { t } = useTranslation()
  const { language, changeLanguage } = useAppLanguage()
  const { area, basePath, role } = useStaffArea()
  const session = useAdminSessionStore((state) => state.session)
  const logoutMutation = useAdminLogoutMutation()
  const hasAreaRole = Boolean(session?.roles.includes(role))
  // The login response has no logo URL, so the header reads it from the profile.
  const profileQuery = useAdminProfileQuery(hasAreaRole)
  const unreadCount = useStaffUnreadCountQuery(hasAreaRole).data ?? 0
  useStaffUnreadRealtime(hasAreaRole && session ? session.user.id : null)

  if (!session || !hasAreaRole) {
    // After a deliberate logout the mutation sends the user back to the
    // marketplace login dialog, so the staff login must not win the redirect.
    // A session of the other staff role signs in again for this area.
    return logoutMutation.isIdle ? <Navigate replace to={`${basePath}/login`} /> : null
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70 bg-card">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="font-heading text-lg font-semibold text-foreground">{t('common.appName')}</span>
            <span className="rounded-full bg-primary/12 px-2.5 py-1 text-xs font-medium text-primary">
              {t(`admin.areas.${area}`)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {languageOptions.map((option) => (
              <Button
                key={option}
                type="button"
                size="sm"
                variant={language === option ? 'secondary' : 'ghost'}
                onClick={() => changeLanguage(option)}
              >
                {option.toUpperCase()}
              </Button>
            ))}
            <NavLink
              to={`${basePath}/chat`}
              aria-label={
                unreadCount > 0 ? t('admin.chat.openWithUnread', { count: unreadCount }) : t('admin.chat.open')
              }
              title={t('admin.chat.title')}
              className={({ isActive }) =>
                cn(
                  'relative inline-flex size-8 items-center justify-center rounded-full transition-colors hover:bg-muted',
                  isActive ? 'bg-muted text-foreground' : 'text-muted-foreground',
                )
              }
            >
              <MessageCircle className="size-4" />
              {unreadCount > 0 ? (
                <span className="absolute -end-1 -top-1 inline-flex min-w-4 justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              ) : null}
            </NavLink>
            <NavLink
              to={`${basePath}/profile`}
              title={t('admin.profile.title')}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-full py-1 ps-1 pe-3 text-sm font-medium transition-colors hover:bg-muted',
                  isActive ? 'bg-muted text-foreground' : 'text-muted-foreground',
                )
              }
            >
              <AdminAvatar
                name={session.user.name}
                logoUrl={profileQuery.data?.logo_url ?? session.user.logo_url}
              />
              <span className="max-w-40 truncate">{session.user.name}</span>
            </NavLink>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
            >
              {logoutMutation.isPending ? t('common.loggingOut') : t('common.logout')}
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:flex-row">
        <nav className="flex shrink-0 gap-1 overflow-x-auto md:w-56 md:flex-col">
          {navigationItems.filter((item) => area === 'admin' || !('adminOnly' in item)).map((item) => (
            <NavLink
              key={item.path}
              to={`${basePath}${item.path}`}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )
              }
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
