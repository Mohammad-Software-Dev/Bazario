import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { StatusTone } from '@/features/admin/lib/status-tone'
import { cn } from '@/lib/utils'

export const adminSelectClassName = 'h-8 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground'

interface FilterTabsProps<T extends string> {
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
}

export function FilterTabs<T extends string>({ value, options, onChange }: FilterTabsProps<T>) {
  return (
    <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
            value === option.value ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

interface SearchBarProps {
  initialValue: string
  placeholder: string
  onSearch: (value: string) => void
  children?: ReactNode
}

// Searches on submit rather than per keystroke, so the list does not reload
// while the admin is still typing.
export function SearchBar({ initialValue, placeholder, onSearch, children }: SearchBarProps) {
  const { t } = useTranslation()
  const [value, setValue] = useState(initialValue)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSearch(value.trim())
  }

  return (
    <form className="flex flex-col gap-2 sm:flex-row" onSubmit={handleSubmit} role="search">
      <Input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="sm:max-w-sm"
      />
      {children}
      <Button type="submit" variant="secondary">
        {t('admin.users.search')}
      </Button>
    </form>
  )
}

export function StatusPill({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  const toneClass = {
    success: 'bg-primary/12 text-primary',
    warning: 'bg-secondary/30 text-secondary-foreground',
    danger: 'bg-destructive/10 text-destructive',
    neutral: 'bg-accent text-accent-foreground',
  }[tone]

  return <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', toneClass)}>{children}</span>
}
