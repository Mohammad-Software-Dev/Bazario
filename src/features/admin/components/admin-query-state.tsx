import { useTranslation } from 'react-i18next'

import { Card, CardContent } from '@/components/ui/card'
import { getApiErrorMessage } from '@/lib/api/api-error'

interface AdminQueryStateProps {
  isLoading: boolean
  error: unknown
  isEmpty: boolean
  emptyText: string
}

// Renders the loading, error, or empty state of an admin list. Returns null
// once there is data to show, so the caller renders its list after it.
export function AdminQueryState({ isLoading, error, isEmpty, emptyText }: AdminQueryStateProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return (
      <div className="grid gap-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-destructive">
          {getApiErrorMessage(error, t('admin.loadError'))}
        </CardContent>
      </Card>
    )
  }

  if (isEmpty) {
    return (
      <Card>
        <CardContent className="py-8 text-sm text-muted-foreground">{emptyText}</CardContent>
      </Card>
    )
  }

  return null
}
