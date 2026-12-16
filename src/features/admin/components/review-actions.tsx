import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import type { ReviewDecision } from '@/features/admin/types/admin.types'
import { getApiErrorMessage } from '@/lib/api/api-error'

interface ReviewActionsProps {
  onDecision: (decision: ReviewDecision) => Promise<unknown>
  rejectDescription: string
  canApprove?: boolean
}

// Approve runs right away; reject asks first because it may refund a paid
// request and cannot be undone from the dashboard.
export function ReviewActions({ onDecision, rejectDescription, canApprove = true }: ReviewActionsProps) {
  const { t } = useTranslation()
  const [pendingDecision, setPendingDecision] = useState<ReviewDecision | null>(null)
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDecision(decision: ReviewDecision) {
    setError(null)
    setPendingDecision(decision)

    try {
      await onDecision(decision)
      setIsRejectDialogOpen(false)
    } catch (decisionError) {
      setError(getApiErrorMessage(decisionError, t('admin.review.error')))
    } finally {
      setPendingDecision(null)
    }
  }

  const isPending = pendingDecision !== null

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => handleDecision('approved')} disabled={isPending || !canApprove}>
          {pendingDecision === 'approved' ? t('admin.review.approving') : t('admin.review.approve')}
        </Button>
        <Button type="button" variant="outline" onClick={() => setIsRejectDialogOpen(true)} disabled={isPending}>
          {t('admin.review.reject')}
        </Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <ConfirmDialog
        open={isRejectDialogOpen}
        onOpenChange={setIsRejectDialogOpen}
        title={t('admin.review.rejectTitle')}
        description={rejectDescription}
        confirmLabel={t('admin.review.reject')}
        onConfirm={() => handleDecision('rejected')}
        isPending={pendingDecision === 'rejected'}
        variant="destructive"
      />
    </div>
  )
}
