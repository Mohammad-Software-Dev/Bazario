import { useTranslation } from 'react-i18next'

interface HiddenByAdminNoticeProps {
  hiddenAt?: string | null
  reason?: string | null
}

// Tells a seller or provider that an admin took this item off the
// marketplace, so they know why it no longer shows up for customers.
export function HiddenByAdminNotice({ hiddenAt, reason }: HiddenByAdminNoticeProps) {
  const { t } = useTranslation()

  if (!hiddenAt) {
    return null
  }

  return (
    <div role="status" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
      <p className="font-medium text-destructive">{t('common.hiddenByAdmin')}</p>
      <p className="text-muted-foreground">
        {reason ? t('common.hiddenByAdminReason', { reason }) : t('common.hiddenByAdminHint')}
      </p>
    </div>
  )
}
