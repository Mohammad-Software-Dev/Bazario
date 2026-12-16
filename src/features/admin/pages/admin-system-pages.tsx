import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PaginationControls } from '@/components/shared/pagination-controls'
import { Card, CardContent } from '@/components/ui/card'
import { FilterTabs, StatusPill } from '@/features/admin/components/admin-filters'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import { useAuditLogQuery, useWebhookEventsQuery } from '@/features/admin/hooks/use-admin-operations'
import type { AuditLogEntry } from '@/features/admin/types/admin.types'
import { formatDateTime } from '@/lib/i18n/format'

function describePayload(entry: AuditLogEntry) {
  const parts = [
    ...Object.entries(entry.subject ?? {}).map(([key, value]) => `${key}=${value}`),
    ...Object.entries(entry.payload ?? {}).map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`),
  ]

  return parts.join(' · ')
}

export function AdminAuditLogPage() {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const logQuery = useAuditLogQuery(page)
  const entries = logQuery.data?.data ?? []

  return (
    <div>
      <AdminPageHeader title={t('admin.auditLog.title')} description={t('admin.auditLog.description')} />

      <AdminQueryState
        isLoading={logQuery.isLoading}
        error={logQuery.error}
        isEmpty={entries.length === 0}
        emptyText={t('admin.auditLog.empty')}
      />

      {entries.length ? (
        <div className={logQuery.isPlaceholderData ? 'space-y-2 opacity-60' : 'space-y-2'}>
          {entries.map((entry) => (
            <Card key={entry.id} className="rounded-xl border-border/70 shadow-none">
              <CardContent className="space-y-1 p-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <StatusPill tone={entry.status_code < 400 ? 'success' : 'danger'}>{entry.status_code}</StatusPill>
                  <span className="font-medium text-foreground">{entry.user?.name ?? t('admin.auditLog.unknownUser')}</span>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                    {entry.method} {entry.path}
                  </code>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(entry.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                </div>
                {describePayload(entry) ? (
                  <p className="break-all text-xs text-muted-foreground">{describePayload(entry)}</p>
                ) : null}
              </CardContent>
            </Card>
          ))}
          <PaginationControls
            currentPage={logQuery.data?.current_page ?? 1}
            lastPage={logQuery.data?.last_page ?? 1}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </div>
  )
}

type WebhookState = 'processed' | 'unprocessed' | ''

export function AdminWebhooksPage() {
  const { t } = useTranslation()
  const [state, setState] = useState<WebhookState>('unprocessed')
  const [page, setPage] = useState(1)
  const eventsQuery = useWebhookEventsQuery({ state, page })
  const events = eventsQuery.data?.data ?? []

  return (
    <div>
      <AdminPageHeader title={t('admin.webhooks.title')} description={t('admin.webhooks.description')} />

      <div className="mb-6">
        <FilterTabs
          value={state}
          onChange={(next) => {
            setState(next)
            setPage(1)
          }}
          options={[
            { value: 'unprocessed', label: t('admin.webhooks.unprocessed') },
            { value: 'processed', label: t('admin.webhooks.processed') },
            { value: '', label: t('common.all') },
          ]}
        />
      </div>

      <AdminQueryState
        isLoading={eventsQuery.isLoading}
        error={eventsQuery.error}
        isEmpty={events.length === 0}
        emptyText={state === 'unprocessed' ? t('admin.webhooks.allProcessed') : t('admin.webhooks.empty')}
      />

      {events.length ? (
        <div className={eventsQuery.isPlaceholderData ? 'space-y-2 opacity-60' : 'space-y-2'}>
          {events.map((event) => (
            <Card key={event.id} className="rounded-xl border-border/70 shadow-none">
              <CardContent className="flex flex-wrap items-center gap-2 p-3 text-sm">
                <StatusPill tone={event.processed_at ? 'success' : 'danger'}>
                  {event.processed_at ? t('admin.webhooks.processed') : t('admin.webhooks.unprocessed')}
                </StatusPill>
                <span className="font-medium text-foreground">{event.type}</span>
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{event.event_id}</code>
                <span className="text-xs text-muted-foreground">
                  {formatDateTime(event.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </CardContent>
            </Card>
          ))}
          <PaginationControls
            currentPage={eventsQuery.data?.current_page ?? 1}
            lastPage={eventsQuery.data?.last_page ?? 1}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </div>
  )
}
