import type { LaravelPaginatedResponse } from '@/lib/api/laravel-pagination'
import type { LocalizedValue } from '@/lib/localized-value'

export interface LocalizedTextFields {
  en?: string | null
  ar?: string | null
}

export interface ProductImage {
  id: number
  product_id: number
  image: string
  image_url?: string | null
}

export interface ProductCategory {
  id: number
  name: LocalizedValue
  image_url?: string | null
}

export interface ProductSellerUser {
  id: number
  name: string
  email: string
  phone: string | null
}

export interface ProductSeller {
  id: number
  user_id: number
  store_name: string
  store_owner_name: string
  logo: string | null
  logo_url?: string | null
  address: string
  description: string | null
  user?: ProductSellerUser | null
}

export interface ProductListItem {
  id: number
  // Average of the visible reviews; null before the first one.
  rating_average?: number | string | null
  rating_count?: number
  // Set when an admin took the product off the marketplace.
  hidden_at?: string | null
  hidden_reason?: string | null
  name: LocalizedValue
  description: LocalizedValue
  name_translations?: LocalizedTextFields | null
  description_translations?: LocalizedTextFields | null
  price: number
  category_id: number
  seller_id: number
  created_at: string
  isNew?: boolean
  images: ProductImage[]
  category: ProductCategory | null
  seller?: ProductSeller | null
}

export type ProductsResult = LaravelPaginatedResponse<ProductListItem>

export type MyProductsResult = LaravelPaginatedResponse<ProductListItem>

export interface SellerProductsResult {
  seller: ProductSeller
  products: ProductsResult
}
