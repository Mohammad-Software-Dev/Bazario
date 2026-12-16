import type { CatalogSearch, CatalogSort } from '@/features/engagement/types/engagement.types'

const SORTS: CatalogSort[] = ['newest', 'price_asc', 'price_desc', 'rating']

function parsePrice(value: string | null) {
  if (value === null || value.trim() === '') return undefined

  const price = Number(value)

  return Number.isFinite(price) && price >= 0 ? price : undefined
}

// The catalog filters live in the URL, so a filtered list can be shared
// and survives a reload.
export function readCatalogSearch(params: URLSearchParams): CatalogSearch {
  const sort = params.get('sort') as CatalogSort | null

  return {
    q: params.get('q')?.trim() ?? '',
    minPrice: parsePrice(params.get('min_price')),
    maxPrice: parsePrice(params.get('max_price')),
    sort: sort && SORTS.includes(sort) ? sort : 'newest',
  }
}

// Returns a copy of the params with the filters applied and the page reset.
export function withCatalogSearch(params: URLSearchParams, search: CatalogSearch) {
  const next = new URLSearchParams(params)
  const entries: Array<[string, string | undefined]> = [
    ['q', search.q || undefined],
    ['min_price', search.minPrice?.toString()],
    ['max_price', search.maxPrice?.toString()],
    ['sort', search.sort === 'newest' ? undefined : search.sort],
  ]

  for (const [key, value] of entries) {
    if (value) {
      next.set(key, value)
    } else {
      next.delete(key)
    }
  }

  next.delete('page')

  return next
}

// The API's parameter names.
export function catalogSearchParams(search: CatalogSearch) {
  return {
    q: search.q || undefined,
    min_price: search.minPrice,
    max_price: search.maxPrice,
    sort: search.sort === 'newest' ? undefined : search.sort,
  }
}
