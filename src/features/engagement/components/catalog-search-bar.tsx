import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { CatalogSearch, CatalogSort } from '@/features/engagement/types/engagement.types'

const sorts: CatalogSort[] = ['newest', 'price_asc', 'price_desc', 'rating']

interface CatalogSearchBarProps {
  value: CatalogSearch
  onChange: (value: CatalogSearch) => void
  placeholder: string
}

function toNumber(value: string) {
  if (value.trim() === '') return undefined

  const number = Number(value)

  return Number.isFinite(number) && number >= 0 ? number : undefined
}

// Text and prices apply on submit; the sort applies right away.
export function CatalogSearchBar({ value, onChange, placeholder }: CatalogSearchBarProps) {
  const { t } = useTranslation()
  const [q, setQ] = useState(value.q)
  const [minPrice, setMinPrice] = useState(value.minPrice?.toString() ?? '')
  const [maxPrice, setMaxPrice] = useState(value.maxPrice?.toString() ?? '')
  const hasFilters = Boolean(value.q || value.minPrice !== undefined || value.maxPrice !== undefined || value.sort !== 'newest')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onChange({ ...value, q: q.trim(), minPrice: toNumber(minPrice), maxPrice: toNumber(maxPrice) })
  }

  function handleReset() {
    setQ('')
    setMinPrice('')
    setMaxPrice('')
    onChange({ q: '', sort: 'newest' })
  }

  return (
    <form role="search" className="flex flex-col gap-2 lg:flex-row lg:items-center" onSubmit={handleSubmit}>
      <Input
        type="search"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="lg:max-w-xs"
      />
      <div className="flex gap-2">
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          value={minPrice}
          onChange={(event) => setMinPrice(event.target.value)}
          placeholder={t('catalog.minPrice')}
          aria-label={t('catalog.minPrice')}
          className="w-28"
        />
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value)}
          placeholder={t('catalog.maxPrice')}
          aria-label={t('catalog.maxPrice')}
          className="w-28"
        />
      </div>
      <select
        value={value.sort}
        onChange={(event) => onChange({ ...value, sort: event.target.value as CatalogSort })}
        aria-label={t('catalog.sortBy')}
        className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground"
      >
        {sorts.map((sort) => (
          <option key={sort} value={sort}>
            {t(`catalog.sorts.${sort}`)}
          </option>
        ))}
      </select>
      <div className="flex gap-2">
        <Button type="submit" variant="secondary">
          {t('catalog.search')}
        </Button>
        {hasFilters ? (
          <Button type="button" variant="ghost" onClick={handleReset}>
            {t('catalog.resetFilters')}
          </Button>
        ) : null}
      </div>
    </form>
  )
}
