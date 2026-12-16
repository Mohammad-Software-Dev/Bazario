import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  cancelAdminBooking,
  changeShopStatus,
  createAdminCategory,
  deleteAdminCategory,
  endActiveAd,
  getActiveAds,
  getAdminBookings,
  getAdminCatalog,
  getAdminCategories,
  getAdminOrders,
  getAdminReports,
  getAdminReviews,
  getAdminShops,
  getAdminStats,
  getAuditLog,
  getWebhookEvents,
  hideCatalogItem,
  refundOrderItem,
  resolveAdminReport,
  setReviewHidden,
  suspendAdminUser,
  unhideCatalogItem,
  unsuspendAdminUser,
  updateAdminCategory,
  type CatalogFilters,
  type ShopFilters,
} from '@/features/admin/api/admin-operations-api'
import type { CatalogType, CategoryFormValues, ReportStatus, ShopType } from '@/features/admin/types/admin.types'

// Shared by every paginated list: the current page stays on screen while the
// next page or filter loads.
const keepPrevious = { placeholderData: keepPreviousData }

export function useAdminStatsQuery() {
  return useQuery({ queryKey: ['admin', 'stats'], queryFn: getAdminStats })
}

export function useSuspendUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, suspend, reason }: { userId: number; suspend: boolean; reason?: string }) =>
      suspend ? suspendAdminUser(userId, reason ?? '') : unsuspendAdminUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] })
    },
  })
}

export function useAdminCategoriesQuery() {
  return useQuery({ queryKey: ['admin', 'categories'], queryFn: getAdminCategories })
}

export function useSaveCategoryMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ categoryId, values }: { categoryId: number | null; values: CategoryFormValues }) =>
      categoryId === null ? createAdminCategory(values) : updateAdminCategory(categoryId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] })
      // The marketplace filters read the same categories.
      queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
  })
}

export function useDeleteCategoryMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (categoryId: number) => deleteAdminCategory(categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
  })
}

export function useAdminShopsQuery(filters: ShopFilters) {
  return useQuery({ queryKey: ['admin', 'shops', filters], queryFn: () => getAdminShops(filters), ...keepPrevious })
}

export function useChangeShopStatusMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ type, shopId, action }: { type: ShopType; shopId: number; action: 'suspend' | 'reactivate' }) =>
      changeShopStatus(type, shopId, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'shops'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
  })
}

export function useAdminCatalogQuery(filters: CatalogFilters) {
  return useQuery({ queryKey: ['admin', 'catalog', filters], queryFn: () => getAdminCatalog(filters), ...keepPrevious })
}

export function useCatalogVisibilityMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ type, itemId, hide, reason }: { type: CatalogType; itemId: number; hide: boolean; reason?: string }) =>
      hide ? hideCatalogItem(type, itemId, reason ?? '') : unhideCatalogItem(type, itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'catalog'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] })
    },
  })
}

export function useAdminOrdersQuery(filters: { status: string; search: string; page: number }) {
  return useQuery({ queryKey: ['admin', 'orders', filters], queryFn: () => getAdminOrders(filters), ...keepPrevious })
}

export function useRefundOrderItemMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ orderId, itemId, reason }: { orderId: number; itemId: number; reason: string }) =>
      refundOrderItem(orderId, itemId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] })
    },
  })
}

export function useAdminBookingsQuery(filters: { status: string; page: number }) {
  return useQuery({ queryKey: ['admin', 'bookings', filters], queryFn: () => getAdminBookings(filters), ...keepPrevious })
}

export function useCancelBookingMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ bookingId, reason }: { bookingId: number; reason: string }) => cancelAdminBooking(bookingId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'bookings'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] })
    },
  })
}

export function useActiveAdsQuery(page: number) {
  return useQuery({ queryKey: ['admin', 'ads', 'active', page], queryFn: () => getActiveAds(page), ...keepPrevious })
}

export function useEndAdMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (adId: number) => endActiveAd(adId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'ads', 'active'] })
    },
  })
}

export function useAdminReviewsQuery(filters: { visibility: 'visible' | 'hidden' | ''; page: number }) {
  return useQuery({ queryKey: ['admin', 'reviews', filters], queryFn: () => getAdminReviews(filters), ...keepPrevious })
}

export function useReviewVisibilityMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ reviewId, hide, reason }: { reviewId: number; hide: boolean; reason?: string }) =>
      setReviewHidden(reviewId, hide, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] })
    },
  })
}

export function useAdminReportsQuery(filters: { status: ReportStatus; page: number }) {
  return useQuery({ queryKey: ['admin', 'reports', filters], queryFn: () => getAdminReports(filters), ...keepPrevious })
}

export function useResolveReportMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ reportId, status, note }: { reportId: number; status: 'resolved' | 'dismissed'; note: string }) =>
      resolveAdminReport(reportId, status, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] })
    },
  })
}

export function useAuditLogQuery(page: number) {
  return useQuery({ queryKey: ['admin', 'audit-log', page], queryFn: () => getAuditLog(page), ...keepPrevious })
}

export function useWebhookEventsQuery(filters: { state: 'processed' | 'unprocessed' | ''; page: number }) {
  return useQuery({
    queryKey: ['admin', 'webhook-events', filters],
    queryFn: () => getWebhookEvents(filters),
    ...keepPrevious,
  })
}
