import type { ApiSuccessResponse } from '@/lib/api/api-error'
import type { LaravelPaginatedResponse } from '@/lib/api/laravel-pagination'

import { adminEndpoints } from '@/features/admin/api/admin-endpoints'
import { adminHttpClient } from '@/features/admin/api/admin-http-client'
import type {
  AdminBooking,
  AdminCatalogItem,
  AdminCategory,
  AdminOrder,
  AdminReport,
  AdminReview,
  AdminShop,
  AdminStats,
  AdminUserListItem,
  AuditLogEntry,
  CatalogType,
  CategoryFormValues,
  ReportStatus,
  ShopStatus,
  ShopType,
  WebhookEvent,
} from '@/features/admin/types/admin.types'
import type { Ad } from '@/features/ads/types/ad.types'

type Paginated<T> = ApiSuccessResponse<LaravelPaginatedResponse<T>>

// Drops empty filters so the URL only carries what the admin picked.
function cleanParams(params: Record<string, string | number | null | undefined>) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null))
}

export async function getAdminStats() {
  const response = await adminHttpClient.get<ApiSuccessResponse<AdminStats>>(adminEndpoints.stats)

  return response.data.result
}

export async function suspendAdminUser(userId: number, reason: string) {
  const response = await adminHttpClient.post<ApiSuccessResponse<AdminUserListItem>>(adminEndpoints.suspendUser(userId), {
    reason: reason || undefined,
  })

  return response.data.result
}

export async function unsuspendAdminUser(userId: number) {
  const response = await adminHttpClient.post<ApiSuccessResponse<AdminUserListItem>>(adminEndpoints.unsuspendUser(userId))

  return response.data.result
}

export async function getAdminCategories() {
  const response = await adminHttpClient.get<ApiSuccessResponse<AdminCategory[]>>(adminEndpoints.categories)

  return response.data.result
}

function buildCategoryFormData(values: CategoryFormValues) {
  const formData = new FormData()

  formData.append('name[en]', values.nameEn)
  formData.append('name[ar]', values.nameAr)
  if (values.type) formData.append('type', values.type)
  if (values.parentId) formData.append('parent_id', String(values.parentId))
  formData.append('description', values.description)
  if (values.image) formData.append('image', values.image)

  return formData
}

export async function createAdminCategory(values: CategoryFormValues) {
  const response = await adminHttpClient.post<ApiSuccessResponse<AdminCategory>>(
    adminEndpoints.categories,
    buildCategoryFormData(values),
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )

  return response.data.result
}

// PHP does not parse multipart PUT bodies, so the update is sent as POST
// with Laravel's method override.
export async function updateAdminCategory(categoryId: number, values: CategoryFormValues) {
  const formData = buildCategoryFormData(values)
  formData.append('_method', 'PUT')

  const response = await adminHttpClient.post<ApiSuccessResponse<AdminCategory>>(
    adminEndpoints.category(categoryId),
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )

  return response.data.result
}

export async function deleteAdminCategory(categoryId: number) {
  await adminHttpClient.delete(adminEndpoints.category(categoryId))
}

export interface ShopFilters {
  type: ShopType
  status: ShopStatus | ''
  search: string
  page: number
}

export async function getAdminShops(filters: ShopFilters) {
  const response = await adminHttpClient.get<Paginated<AdminShop>>(adminEndpoints.shops, {
    params: cleanParams({ ...filters }),
  })

  return response.data.result
}

export async function changeShopStatus(type: ShopType, shopId: number, action: 'suspend' | 'reactivate') {
  await adminHttpClient.post(adminEndpoints.shopAction(type, shopId, action))
}

export interface CatalogFilters {
  type: CatalogType
  visibility: 'visible' | 'hidden' | ''
  search: string
  page: number
}

export async function getAdminCatalog(filters: CatalogFilters) {
  const response = await adminHttpClient.get<Paginated<AdminCatalogItem>>(adminEndpoints.catalog, {
    params: cleanParams({ ...filters }),
  })

  return response.data.result
}

export async function hideCatalogItem(type: CatalogType, itemId: number, reason: string) {
  await adminHttpClient.post(adminEndpoints.catalogAction(type, itemId, 'hide'), { reason: reason || undefined })
}

export async function unhideCatalogItem(type: CatalogType, itemId: number) {
  await adminHttpClient.post(adminEndpoints.catalogAction(type, itemId, 'unhide'))
}

export async function getAdminOrders(filters: { status: string; search: string; page: number }) {
  const response = await adminHttpClient.get<Paginated<AdminOrder>>(adminEndpoints.orders, {
    params: cleanParams({ ...filters }),
  })

  return response.data.result
}

export async function refundOrderItem(orderId: number, itemId: number, reason: string) {
  const response = await adminHttpClient.post<
    ApiSuccessResponse<{ order_status: string; refund: { amount: number; currency_iso: string; status: string } }>
  >(adminEndpoints.refundOrderItem(orderId, itemId), { reason })

  return response.data.result
}

export async function getAdminBookings(filters: { status: string; page: number }) {
  const response = await adminHttpClient.get<Paginated<AdminBooking>>(adminEndpoints.bookings, {
    params: cleanParams({ ...filters }),
  })

  return response.data.result
}

export async function cancelAdminBooking(bookingId: number, reason: string) {
  const response = await adminHttpClient.post<{
    result: { refund: { amount: number; currency_iso: string; status: string } | null }
  }>(adminEndpoints.cancelBooking(bookingId), { reason })

  return response.data.result
}

export async function getActiveAds(page: number) {
  const response = await adminHttpClient.get<{ success: 1; result: LaravelPaginatedResponse<Ad> }>(
    adminEndpoints.activeAds,
    { params: { page } },
  )

  return response.data.result
}

export async function endActiveAd(adId: number) {
  await adminHttpClient.post(adminEndpoints.endAd(adId))
}

export async function getAdminReviews(filters: { visibility: 'visible' | 'hidden' | ''; page: number }) {
  const response = await adminHttpClient.get<Paginated<AdminReview>>(adminEndpoints.reviews, {
    params: cleanParams({ ...filters }),
  })

  return response.data.result
}

export async function setReviewHidden(reviewId: number, hide: boolean, reason = '') {
  await adminHttpClient.post(adminEndpoints.reviewAction(reviewId, hide ? 'hide' : 'unhide'), hide ? { reason: reason || undefined } : {})
}

export async function getAdminReports(filters: { status: ReportStatus; page: number }) {
  const response = await adminHttpClient.get<Paginated<AdminReport>>(adminEndpoints.reports, { params: filters })

  return response.data.result
}

export async function resolveAdminReport(reportId: number, status: 'resolved' | 'dismissed', note: string) {
  await adminHttpClient.post(adminEndpoints.resolveReport(reportId), { status, note: note || undefined })
}

export async function getAuditLog(page: number) {
  const response = await adminHttpClient.get<Paginated<AuditLogEntry>>(adminEndpoints.auditLog, { params: { page } })

  return response.data.result
}

export async function getWebhookEvents(filters: { state: 'processed' | 'unprocessed' | ''; page: number }) {
  const response = await adminHttpClient.get<Paginated<WebhookEvent>>(adminEndpoints.webhookEvents, {
    params: cleanParams({ ...filters }),
  })

  return response.data.result
}
