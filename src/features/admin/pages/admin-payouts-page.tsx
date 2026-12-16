import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import {
  useAdminPayoutsQuery,
  usePayAllMutation,
  usePayUserMutation,
} from '@/features/admin/hooks/use-admin-payouts'
import type { PayoutRecipient } from '@/features/admin/types/admin.types'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { formatMinorMoney } from '@/lib/i18n/format'

function hasPayableBalance(recipient: PayoutRecipient) {
  return recipient.balances.some((balance) => balance.amount > 0)
}

function PayoutRow({ recipient }: { recipient: PayoutRecipient }) {
  const { t, i18n } = useTranslation()
  const payUserMutation = usePayUserMutation()
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const payoutsEnabled = Boolean(recipient.connect_account?.payouts_enabled)
  const canPay = payoutsEnabled && hasPayableBalance(recipient)

  async function handlePay() {
    try {
      await payUserMutation.mutateAsync(recipient.id)
    } finally {
      setIsConfirmOpen(false)
    }
  }

  return (
    <Card className="rounded-2xl border-border/70 shadow-sm">
      <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="font-semibold text-foreground">{recipient.name}</p>
          <p className="text-sm text-muted-foreground">{recipient.email}</p>
          <div className="flex flex-wrap gap-2 text-xs">
            {recipient.roles
              .filter((role) => role === 'seller' || role === 'service_provider')
              .map((role) => (
                <span key={role} className="rounded-full bg-accent px-2 py-0.5 text-accent-foreground">
                  {role === 'seller' ? t('admin.upgradeRequests.seller') : t('admin.upgradeRequests.serviceProvider')}
                </span>
              ))}
            <span
              className={
                payoutsEnabled
                  ? 'rounded-full bg-primary/12 px-2 py-0.5 text-primary'
                  : 'rounded-full bg-destructive/10 px-2 py-0.5 text-destructive'
              }
            >
              {payoutsEnabled ? t('admin.payouts.stripeReady') : t('admin.payouts.stripeNotReady')}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-start gap-2 md:items-end">
          <p className="font-heading text-lg font-semibold text-foreground">
            {recipient.balances.length
              ? recipient.balances
                  .map((balance) => formatMinorMoney(balance.amount, balance.currency_iso, i18n.language))
                  .join(' · ')
              : formatMinorMoney(0, 'EUR', i18n.language)}
          </p>
          <Button type="button" size="sm" onClick={() => setIsConfirmOpen(true)} disabled={!canPay}>
            {t('admin.payouts.pay')}
          </Button>
          {payUserMutation.isError ? (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(payUserMutation.error, t('admin.payouts.payError'))}
            </p>
          ) : null}
          {payUserMutation.isSuccess ? (
            <p className="text-sm text-primary">{t('admin.payouts.paySuccess')}</p>
          ) : null}
        </div>
      </CardContent>

      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title={t('admin.payouts.payTitle')}
        description={t('admin.payouts.payDescription', { name: recipient.name })}
        confirmLabel={t('admin.payouts.pay')}
        onConfirm={handlePay}
        isPending={payUserMutation.isPending}
      />
    </Card>
  )
}

export function AdminPayoutsPage() {
  const { t } = useTranslation()
  const payoutsQuery = useAdminPayoutsQuery()
  const payAllMutation = usePayAllMutation()
  const [isPayAllOpen, setIsPayAllOpen] = useState(false)
  const recipients = payoutsQuery.data ?? []
  const paidCount = payAllMutation.data?.results.filter((result) => result.status === 'ok').length ?? 0

  async function handlePayAll() {
    try {
      await payAllMutation.mutateAsync()
    } finally {
      setIsPayAllOpen(false)
    }
  }

  return (
    <div>
      <AdminPageHeader
        title={t('admin.payouts.title')}
        description={t('admin.payouts.description')}
        actions={
          <Button
            type="button"
            onClick={() => setIsPayAllOpen(true)}
            disabled={!recipients.some(hasPayableBalance) || payAllMutation.isPending}
          >
            {t('admin.payouts.payAll')}
          </Button>
        }
      />

      {payAllMutation.isSuccess ? (
        <p className="mb-4 text-sm text-primary">{t('admin.payouts.payAllSuccess', { count: paidCount })}</p>
      ) : null}
      {payAllMutation.isError ? (
        <p className="mb-4 text-sm text-destructive">
          {getApiErrorMessage(payAllMutation.error, t('admin.payouts.payError'))}
        </p>
      ) : null}

      <AdminQueryState
        isLoading={payoutsQuery.isLoading}
        error={payoutsQuery.error}
        isEmpty={recipients.length === 0}
        emptyText={t('admin.payouts.empty')}
      />

      {recipients.length ? (
        <div className="space-y-3">
          {recipients.map((recipient) => (
            <PayoutRow key={recipient.id} recipient={recipient} />
          ))}
        </div>
      ) : null}

      <ConfirmDialog
        open={isPayAllOpen}
        onOpenChange={setIsPayAllOpen}
        title={t('admin.payouts.payAllTitle')}
        description={t('admin.payouts.payAllDescription')}
        confirmLabel={t('admin.payouts.payAll')}
        onConfirm={handlePayAll}
        isPending={payAllMutation.isPending}
      />
    </div>
  )
}
