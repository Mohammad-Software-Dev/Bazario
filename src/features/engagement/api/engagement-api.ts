import type { ApiSuccessResponse } from '@/lib/api/api-error'
import { httpClient } from '@/lib/api/http-client'

import type {
  FavoriteIds,
  FavoriteItem,
  ItemType,
  ReportReason,
  ReportTargetType,
  Review,
  ReviewsResponse,
} from '@/features/engagement/types/engagement.types'

export const engagementEndpoints = {
  reviews: (type: ItemType, id: number) => `/api/reviews/${type}/${id}`,
  review: (reviewId: number) => `/api/reviews/${reviewId}`,
  reports: '/api/reports',
  favorites: '/api/favorites',
  favoriteIds: '/api/favorites/ids',
  favorite: (type: ItemType, id: number) => `/api/favorites/${type}/${id}`,
} as const

export async function getReviews(type: ItemType, id: number, page = 1) {
  const response = await httpClient.get<ReviewsResponse>(engagementEndpoints.reviews(type, id), { params: { page } })

  return response.data.result
}

export async function saveReview(type: ItemType, id: number, payload: { rating: number; comment: string }) {
  const response = await httpClient.post<ApiSuccessResponse<Review>>(engagementEndpoints.reviews(type, id), {
    rating: payload.rating,
    comment: payload.comment || null,
  })

  return response.data.result
}

export async function deleteReview(reviewId: number) {
  await httpClient.delete(engagementEndpoints.review(reviewId))
}

export async function reportContent(payload: { type: ReportTargetType; id: number; reason: ReportReason; details: string }) {
  const response = await httpClient.post<ApiSuccessResponse<[]>>(engagementEndpoints.reports, {
    ...payload,
    details: payload.details || null,
  })

  return response.data
}

export async function getFavorites() {
  const response = await httpClient.get<ApiSuccessResponse<FavoriteItem[]>>(engagementEndpoints.favorites)

  return response.data.result
}

export async function getFavoriteIds() {
  const response = await httpClient.get<ApiSuccessResponse<FavoriteIds>>(engagementEndpoints.favoriteIds)

  return response.data.result
}

export async function addFavorite(type: ItemType, id: number) {
  await httpClient.post(engagementEndpoints.favorites, { type, id })
}

export async function removeFavorite(type: ItemType, id: number) {
  await httpClient.delete(engagementEndpoints.favorite(type, id))
}
