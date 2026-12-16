import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface ReasonDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  onConfirm: (reason: string) => void
  isPending?: boolean
  errorMessage?: string | null
  reasonRequired?: boolean
  variant?: 'default' | 'destructive'
}

// A confirmation that also asks why, for actions whose reason should be on
// record (hiding a product, suspending an account, cancelling a booking).
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  isPending = false,
  errorMessage,
  reasonRequired = false,
  variant = 'destructive',
}: ReasonDialogProps) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const trimmed = reason.trim()

  function handleOpenChange(nextOpen: boolean) {
    if (isPending) return
    if (!nextOpen) setReason('')
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="admin-reason">
            {reasonRequired ? t('admin.common.reason') : t('admin.common.reasonOptional')}
          </Label>
          <Textarea
            id="admin-reason"
            value={reason}
            maxLength={255}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>

        {errorMessage ? <p className="text-sm text-destructive">{errorMessage}</p> : null}

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isPending}>
            {t('common.cancel')}
          </Button>
          <Button
            variant={variant === 'destructive' ? 'destructive' : 'default'}
            onClick={() => onConfirm(trimmed)}
            disabled={isPending || (reasonRequired && !trimmed)}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
