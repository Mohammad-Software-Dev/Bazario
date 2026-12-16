import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { HiddenByAdminNotice } from '@/components/shared/hidden-by-admin-notice'
import { renderWithProviders } from '@/test/render-with-providers'

describe('HiddenByAdminNotice', () => {
  it('renders nothing for a visible item', () => {
    const { container } = renderWithProviders(<HiddenByAdminNotice hiddenAt={null} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('shows the admin reason for a hidden item', () => {
    renderWithProviders(<HiddenByAdminNotice hiddenAt="2026-12-17T10:00:00Z" reason="Counterfeit" />)

    expect(screen.getByText('Hidden by an admin')).toBeInTheDocument()
    expect(screen.getByText('Customers cannot see this. Reason: Counterfeit')).toBeInTheDocument()
  })
})
