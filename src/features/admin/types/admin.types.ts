import type { ApiSuccessResponse } from '@/lib/api/api-error'
import type { LaravelPaginatedResponse } from '@/lib/api/laravel-pagination'

import type { Ad } from '@/features/ads/types/ad.types'
import type { LoginResult, Role } from '@/features/auth/types/auth.types'
import type { ListingRecord } from '@/features/listings/types/listing.types'

export type ReviewDecision = 'approved' | 'rejected'

// Staff sign-ins answer either with a session or, when two-factor sign-in
// is on, with a challenge to confirm with the emailed code.
export interface StaffLoginChallenge {
  two_factor_required: true
  challenge: string
}

export type AdminLoginResponse = ApiSuccessResponse<LoginResult | StaffLoginChallenge>
export type StaffSessionResponse = ApiSuccessResponse<LoginResult>

export interface AdminProfile {
  id: number
  name: string
  email: string
  phone: string | null
  logo: string | null
  logo_url: string | null
  roles: string[]
}

export interface UpdateAdminProfilePayload {
  name: string
  email: string
  phone?: string
  logo?: File | null
  removeLogo?: boolean
}

export interface UpgradeRequestUser {
  id: number
  name: string
  email: string
  phone: string | null
}

export interface UpgradeRequestAttachment {
  id: number
  file: string
  name: string | null
  type: string | null
}

interface UpgradeRequestBase {
  id: number
  user_id: number
  address: string
  logo: string | null
  logo_url?: string | null
  description: string | null
  status: string
  created_at: string
  user: UpgradeRequestUser | null
  attachments: UpgradeRequestAttachment[]
}

export interface SellerUpgradeRequest extends UpgradeRequestBase {
  store_owner_name: string
  store_name: string
}

export interface ServiceProviderUpgradeRequest extends UpgradeRequestBase {
  name: string
}

export type UpgradeRequestsResponse = ApiSuccessResponse<{
  sellers: SellerUpgradeRequest[]
  service_providers: ServiceProviderUpgradeRequest[]
}>

export type PendingListingsResponse = ApiSuccessResponse<LaravelPaginatedResponse<ListingRecord>>

export interface PendingAdsResponse {
  success: 1
  result: LaravelPaginatedResponse<Ad>
}

export interface PlatformSettings {
  platform_fee_percent: number
  announcement_price_per_day: number
  ad_price_per_day_golden_ad: number
  ad_price_per_day_silver_ad: number
  ad_price_per_day_normal_ad: number
}

export interface PayoutBalance {
  currency_iso: string
  // Minor units (cents).
  amount: number
}

export interface PayoutConnectAccount {
  stripe_account_id: string
  payouts_enabled: boolean
}

export interface PayoutRecipient {
  id: number
  name: string
  email: string
  roles: string[]
  balances: PayoutBalance[]
  connect_account: PayoutConnectAccount | null
}

export interface AdminUserListItem {
  id: number
  name: string
  email: string
  phone: string | null
  logo_url: string | null
  roles: Role[]
  suspended_at?: string | null
  suspension_reason?: string | null
  created_at: string
}

export interface MoneyByCurrency {
  currency_iso: string
  // Minor units (cents).
  total_amount: number
  platform_fee_amount: number
}

export interface AdminStats {
  open_reports: number
  users: { total: number; new_last_7_days: number; new_last_30_days: number; suspended: number }
  orders: { paid_total: number; paid_last_30_days: number }
  revenue: MoneyByCurrency[]
}

export type ShopType = 'seller' | 'service_provider'
export type ShopStatus = 'approved' | 'suspended'

export interface AdminShop {
  id: number
  type: ShopType
  name: string
  logo_url: string | null
  address: string | null
  status: ShopStatus
  items_count: number
  owner: { id: number; name: string; email: string; phone: string | null } | null
  created_at: string
}

export type CatalogType = 'product' | 'service'

export interface AdminCatalogItem {
  id: number
  type: CatalogType
  title: string
  price: number | string | null
  currency_iso: string
  image_url: string | null
  shop_name: string | null
  owner: { id: number; name: string; email: string } | null
  hidden_at: string | null
  hidden_reason: string | null
  created_at: string
}

export interface AdminCategory {
  id: number
  name: string | null
  name_translations: { en?: string | null; ar?: string | null } | null
  image_url: string | null
  parent_id: number | null
  type: string | null
  description: string | null
}

export interface CategoryFormValues {
  nameEn: string
  nameAr: string
  type: string
  parentId: number | null
  description: string
  image: File | null
}

export interface AdminOrder {
  id: number
  status: string
  currency_iso: string
  total_amount: number
  platform_fee_amount: number
  items: Array<{
    id: number
    title: string | null
    kind: 'product' | 'service' | 'other'
    quantity: number
    gross_amount: number
    status: string | null
    // A paid product whose earnings have not been transferred to the seller yet.
    refundable: boolean
    paid_out: boolean
  }>
  buyer: { id: number; name: string; email: string } | null
  placed_at: string | null
  paid_at: string | null
  created_at: string
}

export interface AdminBooking {
  id: number
  status: string
  service_title: string | null
  starts_at: string
  ends_at: string
  timezone: string | null
  provider: { id: number; name: string; email: string } | null
  customer: { id: number; name: string; email: string } | null
  order_id: number | null
  order_status: string | null
  amount: number | null
  currency_iso: string | null
  cancellation_reason: string | null
  can_cancel: boolean
}

export interface AuditLogEntry {
  id: number
  method: string
  path: string
  route: string | null
  subject: Record<string, string | number> | null
  payload: Record<string, unknown> | null
  status_code: number
  ip: string | null
  created_at: string
  user: { id: number; name: string; email: string } | null
}

export interface ModerationTarget {
  type: 'product' | 'service' | 'user' | null
  id: number
  title: string | null
  subtitle: string | null
  state: 'visible' | 'hidden' | 'active' | 'suspended'
}

export interface AdminReview {
  id: number
  rating: number
  comment: string | null
  author: { id: number; name: string; email: string } | null
  item: ModerationTarget | null
  hidden_at: string | null
  hidden_reason: string | null
  created_at: string
}

export type ReportStatus = 'open' | 'resolved' | 'dismissed'

export interface AdminReport {
  id: number
  reason: string
  details: string | null
  status: ReportStatus
  reporter: { id: number; name: string; email: string } | null
  target: ModerationTarget | null
  handler: string | null
  handled_at: string | null
  resolution_note: string | null
  created_at: string
}

export interface WebhookEvent {
  id: number
  event_id: string
  type: string
  processed_at: string | null
  created_at: string
}

// "user" returns a staff account to the marketplace.
export type StaffRoleChoice = 'admin' | 'moderator' | 'user'

export type AdminUsersResponse = ApiSuccessResponse<LaravelPaginatedResponse<AdminUserListItem>>

export interface AdminUsersFilters {
  page: number
  search: string
  role: Role | ''
  status?: 'active' | 'suspended' | ''
}

export interface PayAllResult {
  message: string
  results: Array<{
    user_id: number
    status: 'ok' | 'skipped'
    reason?: string
  }>
}
