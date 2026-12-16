import { useQuery } from '@tanstack/react-query'

import type { CatalogSearch } from '@/features/engagement/types/engagement.types'

import { getServices } from '@/features/services/api/services-api'

interface UseServicesQueryOptions {
  categoryId?: number
  search?: CatalogSearch
  page?: number
  perPage?: number
}

export function useServicesQuery(options: UseServicesQueryOptions = {}) {
  return useQuery({
    queryKey: ['services', options],
    queryFn: () => getServices(options),
  })
}
