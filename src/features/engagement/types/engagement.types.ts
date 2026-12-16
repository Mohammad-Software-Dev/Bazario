import type { ApiSuccessResponse } from '@/lib/api/api-error'
import type { LaravelPaginatedResponse } from '@/lib/api/laravel-pagination'

export type ItemType = 'product' | 'service'
export type ReportTargetType = ItemType | 'user'
export type ReportReason = 'spam' | 'fraud' | 'counterfeit' | 'inappropriate' | 'other'
export type CatalogSort = 'newest' | 'price_asc' | 'price_desc' | 'rating'

export interface Review {
  id: number
  rating: number
  comment: string | null
  author: string | null
  created_at: string
  updated_at: string
}

export interface RatingSummary {
  average: number | null
  count: number
  // Number of reviews per star value, 5 down to 1.
  distribution: Record<string, number>
}

export type ReviewsResponse = ApiSuccessResponse<{
  summary: RatingSummary
  reviews: LaravelPaginatedResponse<Review>
  can_review: boolean
  my_review: Review | null
}>

export interface FavoriteItem {
  type: ItemType
  id: number
  title: string | null
  price: number | string | null
  currency_iso: string
  image_url: string | null
  rating_average: number | null
  rating_count: number
  saved_at: string
}

export type FavoriteIds = Record<ItemType, number[]>

export interface CatalogSearch {
  q: string
  minPrice?: number
  maxPrice?: number
  sort: CatalogSort
}
