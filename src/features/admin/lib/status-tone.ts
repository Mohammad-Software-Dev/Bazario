export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral'

// Colors an order or booking status in the admin lists.
export function orderStatusTone(status: string): StatusTone {
  if (status === 'paid' || status === 'completed' || status === 'confirmed') return 'success'
  if (status.includes('refund') || status.includes('cancel')) return 'danger'
  if (status === 'requires_payment' || status === 'pending' || status === 'requested') return 'warning'

  return 'neutral'
}
