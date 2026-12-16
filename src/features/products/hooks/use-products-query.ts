import { useQuery } from '@tanstack/react-query'

import type { CatalogSearch } from '@/features/engagement/types/engagement.types'

import { getProducts } from '@/features/products/api/products-api'

interface UseProductsQueryOptions {
  categoryId?: number
  search?: CatalogSearch
  page?: number
  perPage?: number
}

export function useProductsQuery(options: UseProductsQueryOptions = {}) {
  return useQuery({
    queryKey: ['products', options],
    queryFn: () => getProducts(options),
  })
}
