import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router-dom'

import { staffAreas, type StaffArea } from '@/features/admin/lib/staff-area'

type PageModule = Record<string, ComponentType>

// Staff pages load on first visit, so marketplace visitors never download
// the dashboard code.
function page(path: string | undefined, importer: () => Promise<PageModule>, exportName: string): RouteObject {
  const lazy = async () => ({ Component: (await importer())[exportName] })

  return path === undefined ? { index: true, lazy } : { path, lazy }
}

function createStaffRoutes(area: StaffArea): RouteObject[] {
  const { basePath } = staffAreas[area]

  return [
    {
      path: `${basePath}/login`,
      lazy: async () => {
        const { AdminLoginPage } = await import('@/features/admin/pages/admin-login-page')

        return { element: <AdminLoginPage area={area} /> }
      },
    },
    {
      path: basePath,
      lazy: async () => {
        const { AdminLayout } = await import('@/features/admin/components/admin-layout')

        return { element: <AdminLayout area={area} /> }
      },
      children: [
        page(undefined, () => import('@/features/admin/pages/admin-dashboard-page'), 'AdminDashboardPage'),
        page('users', () => import('@/features/admin/pages/admin-users-page'), 'AdminUsersPage'),
        page('upgrade-requests', () => import('@/features/admin/pages/admin-upgrade-requests-page'), 'AdminUpgradeRequestsPage'),
        page('shops', () => import('@/features/admin/pages/admin-shops-page'), 'AdminShopsPage'),
        page('catalog', () => import('@/features/admin/pages/admin-catalog-page'), 'AdminCatalogPage'),
        page('categories', () => import('@/features/admin/pages/admin-categories-page'), 'AdminCategoriesPage'),
        page('reports', () => import('@/features/admin/pages/admin-moderation-pages'), 'AdminReportsPage'),
        page('reviews', () => import('@/features/admin/pages/admin-moderation-pages'), 'AdminReviewsPage'),
        page('orders', () => import('@/features/admin/pages/admin-orders-page'), 'AdminOrdersPage'),
        page('bookings', () => import('@/features/admin/pages/admin-bookings-page'), 'AdminBookingsPage'),
        page('announcements', () => import('@/features/admin/pages/admin-listings-page'), 'AdminListingsPage'),
        page('ads', () => import('@/features/admin/pages/admin-ads-page'), 'AdminAdsPage'),
        page('payouts', () => import('@/features/admin/pages/admin-payouts-page'), 'AdminPayoutsPage'),
        // Settings and the logs are admin-only; moderators fall through to the
        // marketplace not-found page.
        ...(area === 'admin'
          ? [
              page('settings', () => import('@/features/admin/pages/admin-settings-page'), 'AdminSettingsPage'),
              page('audit-log', () => import('@/features/admin/pages/admin-system-pages'), 'AdminAuditLogPage'),
              page('webhooks', () => import('@/features/admin/pages/admin-system-pages'), 'AdminWebhooksPage'),
            ]
          : []),
        page('profile', () => import('@/features/admin/pages/admin-profile-page'), 'AdminProfilePage'),
        page('chat', () => import('@/features/admin/pages/admin-chat-page'), 'AdminChatPage'),
        page('chat/:conversationId', () => import('@/features/admin/pages/admin-chat-page'), 'AdminChatPage'),
      ],
    },
  ]
}

// The admin and moderator areas sit outside MainLayout: they have their own
// header, their own session, and none of the marketplace navigation.
export const adminRoutes: RouteObject[] = [...createStaffRoutes('admin'), ...createStaffRoutes('moderator')]
