import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { Card, CardContent } from '@/components/ui/card'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { useAdminPendingAdsQuery } from '@/features/admin/hooks/use-admin-ads'
import { useAdminPendingListingsQuery } from '@/features/admin/hooks/use-admin-listings'
import { useAdminStatsQuery } from '@/features/admin/hooks/use-admin-operations'
import { useAdminPayoutsQuery } from '@/features/admin/hooks/use-admin-payouts'
import { useAdminUpgradeRequestsQuery } from '@/features/admin/hooks/use-admin-upgrade-requests'
import { useStaffArea } from '@/features/admin/lib/staff-area'
import { formatMinorMoney } from '@/lib/i18n/format'

interface StatCardProps {
  label: string
  value: number | undefined
  to: string
  isLoading: boolean
}

function StatCard({ label, value, to, isLoading }: StatCardProps) {
  return (
    <Link to={to} className="block">
      <Card className="h-full rounded-2xl border-border/70 shadow-sm transition-colors hover:bg-muted/50">
        <CardContent className="space-y-2 p-5">
          <p className="text-sm text-muted-foreground">{label}</p>
          {isLoading ? (
            <div className="h-9 w-16 animate-pulse rounded-lg bg-muted" />
          ) : (
            <p className="font-heading text-3xl font-semibold text-foreground">{value ?? '–'}</p>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}

function MetricCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="rounded-2xl border-border/70 shadow-sm">
      <CardContent className="space-y-1 p-5">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="font-heading text-2xl font-semibold text-foreground">{value}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  )
}

function PlatformMetrics() {
  const { t, i18n } = useTranslation()
  const statsQuery = useAdminStatsQuery()
  const stats = statsQuery.data

  if (statsQuery.isLoading) {
    return <div className="mb-8 h-28 animate-pulse rounded-2xl bg-muted" />
  }

  if (!stats) {
    return null
  }

  // Revenue can come in several currencies; each gets its own line.
  const revenue = stats.revenue.length
    ? stats.revenue.map((row) => formatMinorMoney(row.total_amount, row.currency_iso, i18n.language)).join(' · ')
    : formatMinorMoney(0, 'EUR', i18n.language)
  const fees = stats.revenue.length
    ? stats.revenue.map((row) => formatMinorMoney(row.platform_fee_amount, row.currency_iso, i18n.language)).join(' · ')
    : formatMinorMoney(0, 'EUR', i18n.language)

  return (
    <section className="mb-8 space-y-3">
      <h2 className="font-heading text-lg font-semibold text-foreground">{t('admin.dashboard.platform')}</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label={t('admin.dashboard.users')}
          value={String(stats.users.total)}
          hint={t('admin.dashboard.newUsers', { week: stats.users.new_last_7_days, month: stats.users.new_last_30_days })}
        />
        <MetricCard
          label={t('admin.dashboard.paidOrders')}
          value={String(stats.orders.paid_total)}
          hint={t('admin.dashboard.lastThirtyDays', { count: stats.orders.paid_last_30_days })}
        />
        <MetricCard label={t('admin.dashboard.revenue')} value={revenue} />
        <MetricCard label={t('admin.dashboard.platformFees')} value={fees} />
      </div>
    </section>
  )
}

export function AdminDashboardPage() {
  const { t } = useTranslation()
  const { basePath } = useStaffArea()
  const statsQuery = useAdminStatsQuery()
  const upgradeRequestsQuery = useAdminUpgradeRequestsQuery()
  const listingsQuery = useAdminPendingListingsQuery()
  const adsQuery = useAdminPendingAdsQuery()
  const payoutsQuery = useAdminPayoutsQuery()

  const upgradeRequestCount = upgradeRequestsQuery.data
    ? upgradeRequestsQuery.data.sellers.length + upgradeRequestsQuery.data.service_providers.length
    : undefined
  const payableRecipientCount = payoutsQuery.data?.filter((recipient) =>
    recipient.balances.some((balance) => balance.amount > 0),
  ).length

  return (
    <div>
      <AdminPageHeader title={t('admin.dashboard.title')} description={t('admin.dashboard.description')} />

      <PlatformMetrics />

      <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">{t('admin.dashboard.waiting')}</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('admin.dashboard.openReports')}
          value={statsQuery.data?.open_reports}
          to={`${basePath}/reports`}
          isLoading={statsQuery.isLoading}
        />
        <StatCard
          label={t('admin.dashboard.pendingUpgradeRequests')}
          value={upgradeRequestCount}
          to={`${basePath}/upgrade-requests`}
          isLoading={upgradeRequestsQuery.isLoading}
        />
        <StatCard
          label={t('admin.dashboard.pendingAnnouncements')}
          value={listingsQuery.data?.total}
          to={`${basePath}/announcements`}
          isLoading={listingsQuery.isLoading}
        />
        <StatCard
          label={t('admin.dashboard.pendingAds')}
          value={adsQuery.data?.total}
          to={`${basePath}/ads`}
          isLoading={adsQuery.isLoading}
        />
        <StatCard
          label={t('admin.dashboard.payableRecipients')}
          value={payableRecipientCount}
          to={`${basePath}/payouts`}
          isLoading={payoutsQuery.isLoading}
        />
      </div>
    </div>
  )
}
