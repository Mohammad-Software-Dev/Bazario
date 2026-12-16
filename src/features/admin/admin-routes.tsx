import type { RouteObject } from 'react-router-dom'

import { AdminLayout } from '@/features/admin/components/admin-layout'
import { staffAreas, type StaffArea } from '@/features/admin/lib/staff-area'
import { AdminAdsPage } from '@/features/admin/pages/admin-ads-page'
import { AdminBookingsPage } from '@/features/admin/pages/admin-bookings-page'
import { AdminCatalogPage } from '@/features/admin/pages/admin-catalog-page'
import { AdminCategoriesPage } from '@/features/admin/pages/admin-categories-page'
import { AdminChatPage } from '@/features/admin/pages/admin-chat-page'
import { AdminDashboardPage } from '@/features/admin/pages/admin-dashboard-page'
import { AdminListingsPage } from '@/features/admin/pages/admin-listings-page'
import { AdminOrdersPage } from '@/features/admin/pages/admin-orders-page'
import { AdminLoginPage } from '@/features/admin/pages/admin-login-page'
import { AdminReportsPage, AdminReviewsPage } from '@/features/admin/pages/admin-moderation-pages'
import { AdminPayoutsPage } from '@/features/admin/pages/admin-payouts-page'
import { AdminProfilePage } from '@/features/admin/pages/admin-profile-page'
import { AdminSettingsPage } from '@/features/admin/pages/admin-settings-page'
import { AdminShopsPage } from '@/features/admin/pages/admin-shops-page'
import { AdminAuditLogPage, AdminWebhooksPage } from '@/features/admin/pages/admin-system-pages'
import { AdminUpgradeRequestsPage } from '@/features/admin/pages/admin-upgrade-requests-page'
import { AdminUsersPage } from '@/features/admin/pages/admin-users-page'

function createStaffRoutes(area: StaffArea): RouteObject[] {
  const { basePath } = staffAreas[area]

  return [
    { path: `${basePath}/login`, element: <AdminLoginPage area={area} /> },
    {
      path: basePath,
      element: <AdminLayout area={area} />,
      children: [
        { index: true, element: <AdminDashboardPage /> },
        { path: 'users', element: <AdminUsersPage /> },
        { path: 'upgrade-requests', element: <AdminUpgradeRequestsPage /> },
        { path: 'shops', element: <AdminShopsPage /> },
        { path: 'catalog', element: <AdminCatalogPage /> },
        { path: 'categories', element: <AdminCategoriesPage /> },
        { path: 'reports', element: <AdminReportsPage /> },
        { path: 'reviews', element: <AdminReviewsPage /> },
        { path: 'orders', element: <AdminOrdersPage /> },
        { path: 'bookings', element: <AdminBookingsPage /> },
        { path: 'announcements', element: <AdminListingsPage /> },
        { path: 'ads', element: <AdminAdsPage /> },
        { path: 'payouts', element: <AdminPayoutsPage /> },
        // Settings and the logs are admin-only; moderators fall through to the
        // marketplace not-found page.
        ...(area === 'admin'
          ? [
              { path: 'settings', element: <AdminSettingsPage /> },
              { path: 'audit-log', element: <AdminAuditLogPage /> },
              { path: 'webhooks', element: <AdminWebhooksPage /> },
            ]
          : []),
        { path: 'profile', element: <AdminProfilePage /> },
        { path: 'chat', element: <AdminChatPage /> },
        { path: 'chat/:conversationId', element: <AdminChatPage /> },
      ],
    },
  ]
}

// The admin and moderator areas sit outside MainLayout: they have their own
// header, their own session, and none of the marketplace navigation.
export const adminRoutes: RouteObject[] = [...createStaffRoutes('admin'), ...createStaffRoutes('moderator')]
