import { adminEndpoints } from '@/features/admin/api/admin-endpoints'
import { adminHttpClient } from '@/features/admin/api/admin-http-client'
import type { ApiSuccessResponse } from '@/lib/api/api-error'

import type {
  AdminLoginResponse,
  AdminProfile,
  AdminUserListItem,
  AdminUsersFilters,
  AdminUsersResponse,
  StaffRoleChoice,
  StaffSessionResponse,
  PayAllResult,
  PayoutRecipient,
  PendingAdsResponse,
  PendingListingsResponse,
  PlatformSettings,
  ReviewDecision,
  UpdateAdminProfilePayload,
  UpgradeRequestsResponse,
} from '@/features/admin/types/admin.types'
import type { LoginPayload, UpdatePasswordPayload } from '@/features/auth/types/auth.types'
import { normalizeListingsPagination } from '@/features/listings/lib/listing-mappers'

function toDecisionPath(decision: ReviewDecision) {
  return decision === 'approved' ? 'approve' : 'reject'
}

export async function adminLogin(payload: LoginPayload, endpoint: string = adminEndpoints.login) {
  const response = await adminHttpClient.post<AdminLoginResponse>(endpoint, payload)

  return response.data
}

export async function verifyStaffLogin(challenge: string, code: string) {
  const response = await adminHttpClient.post<StaffSessionResponse>(adminEndpoints.verifyStaffLogin, { challenge, code })

  return response.data
}

export async function adminLogout() {
  await adminHttpClient.post(adminEndpoints.logout)
}

export async function getAdminProfile() {
  const response = await adminHttpClient.get<ApiSuccessResponse<AdminProfile>>(adminEndpoints.profile)

  return response.data.result
}

export async function updateAdminProfile(payload: UpdateAdminProfilePayload) {
  const formData = new FormData()

  formData.append('name', payload.name)
  formData.append('email', payload.email)
  formData.append('phone', payload.phone ?? '')

  if (payload.logo) {
    formData.append('logo', payload.logo)
  } else if (payload.removeLogo) {
    formData.append('remove_logo', '1')
  }

  const response = await adminHttpClient.post<ApiSuccessResponse<AdminProfile>>(adminEndpoints.profile, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })

  return response.data.result
}

export async function updateAdminPassword(payload: UpdatePasswordPayload) {
  const response = await adminHttpClient.post(adminEndpoints.updatePassword, payload)

  return response.data
}

export async function getUpgradeRequests() {
  const response = await adminHttpClient.get<UpgradeRequestsResponse>(adminEndpoints.upgradeRequests)

  return response.data.result
}

export async function reviewSellerRequest(sellerId: number, decision: ReviewDecision) {
  const response = await adminHttpClient.post(adminEndpoints.reviewSeller(sellerId, toDecisionPath(decision)))

  return response.data
}

export async function reviewServiceProviderRequest(serviceProviderId: number, decision: ReviewDecision) {
  const response = await adminHttpClient.post(
    adminEndpoints.reviewServiceProvider(serviceProviderId, toDecisionPath(decision)),
  )

  return response.data
}

export async function getPendingListings(page = 1) {
  const response = await adminHttpClient.get<PendingListingsResponse>(adminEndpoints.pendingListings, {
    params: { page },
  })

  return normalizeListingsPagination(response.data.result)
}

export async function reviewListing(listingId: number, status: ReviewDecision) {
  const response = await adminHttpClient.post(adminEndpoints.listingStatus(listingId), { status })

  return response.data
}

export async function getPendingAds(page = 1) {
  const response = await adminHttpClient.get<PendingAdsResponse>(adminEndpoints.pendingAds, {
    params: { page },
  })

  return response.data.result
}

export async function reviewAd(adId: number, status: ReviewDecision) {
  const response = await adminHttpClient.post(adminEndpoints.adStatus(adId), { status })

  return response.data
}

export async function getPlatformSettings() {
  const response = await adminHttpClient.get<PlatformSettings>(adminEndpoints.settings)

  return response.data
}

export async function updatePlatformSettings(payload: PlatformSettings) {
  const response = await adminHttpClient.put<PlatformSettings & { message: string }>(
    adminEndpoints.settings,
    payload,
  )

  return response.data
}

export async function getPayouts() {
  const response = await adminHttpClient.get<{ result: PayoutRecipient[] }>(adminEndpoints.payouts)

  return response.data.result
}

export async function payUser(userId: number) {
  const response = await adminHttpClient.post<{ message: string }>(adminEndpoints.payUser(userId))

  return response.data
}

export async function getAdminUsers({ page, search, role, status }: AdminUsersFilters) {
  const response = await adminHttpClient.get<AdminUsersResponse>(adminEndpoints.users, {
    params: {
      page,
      search: search || undefined,
      role: role || undefined,
      status: status || undefined,
    },
  })

  return response.data.result
}

export async function deleteAdminUser(userId: number) {
  const response = await adminHttpClient.delete<{ success: number; message: string }>(
    adminEndpoints.deleteUser(userId),
  )

  return response.data
}

export async function updateAdminUserRole(userId: number, role: StaffRoleChoice) {
  const response = await adminHttpClient.put<ApiSuccessResponse<AdminUserListItem>>(
    adminEndpoints.userRole(userId),
    { role },
  )

  return response.data.result
}

export async function payAll() {
  const response = await adminHttpClient.post<PayAllResult>(adminEndpoints.payAll)

  return response.data
}
