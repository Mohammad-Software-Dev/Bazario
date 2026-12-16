import { Flag } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useReportMutation } from '@/features/engagement/hooks/use-engagement'
import type { ReportReason, ReportTargetType } from '@/features/engagement/types/engagement.types'
import { getApiErrorMessage } from '@/lib/api/api-error'
import { useAuth } from '@/lib/auth/use-auth'
import { useUiStore } from '@/stores/ui-store'

const reasons: ReportReason[] = ['spam', 'fraud', 'counterfeit', 'inappropriate', 'other']

interface ReportButtonProps {
  type: ReportTargetType
  id: number
}

export function ReportButton({ type, id }: ReportButtonProps) {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  const openLoginDialog = useUiStore((state) => state.openLoginDialog)
  const reportMutation = useReportMutation()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<ReportReason>('spam')
  const [details, setDetails] = useState('')

  function handleOpen() {
    if (!isAuthenticated) {
      openLoginDialog()
      return
    }

    reportMutation.reset()
    setReason('spam')
    setDetails('')
    setOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      await reportMutation.mutateAsync({ type, id, reason, details: details.trim() })
    } catch {
      // The error is rendered below.
    }
  }

  return (
    <>
      <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={handleOpen}>
        <Flag className="size-4" />
        {t('engagement.report')}
      </Button>

      <Dialog open={open} onOpenChange={(next) => !reportMutation.isPending && setOpen(next)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('engagement.reportTitle')}</DialogTitle>
            <DialogDescription>{t('engagement.reportDescription')}</DialogDescription>
          </DialogHeader>

          {reportMutation.isSuccess ? (
            <div className="space-y-4">
              <p className="text-sm text-primary">{t('engagement.reportThanks')}</p>
              <div className="flex justify-end">
                <Button onClick={() => setOpen(false)}>{t('common.close')}</Button>
              </div>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t('engagement.reportReason')}</legend>
                {reasons.map((option) => (
                  <label key={option} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="report-reason"
                      value={option}
                      checked={reason === option}
                      onChange={() => setReason(option)}
                    />
                    {t(`engagement.reasons.${option}`)}
                  </label>
                ))}
              </fieldset>

              <div className="space-y-2">
                <Label htmlFor="report-details">{t('engagement.reportDetails')}</Label>
                <Textarea
                  id="report-details"
                  value={details}
                  maxLength={2000}
                  onChange={(event) => setDetails(event.target.value)}
                />
              </div>

              {reportMutation.isError ? (
                <p className="text-sm text-destructive">
                  {getApiErrorMessage(reportMutation.error, t('engagement.reportError'))}
                </p>
              ) : null}

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={reportMutation.isPending}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={reportMutation.isPending}>
                  {t('engagement.sendReport')}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
