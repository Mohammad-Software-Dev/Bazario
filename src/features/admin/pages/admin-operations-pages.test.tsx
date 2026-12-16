import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { StaffAreaContext, staffAreas, type StaffArea } from '@/features/admin/lib/staff-area'
import { AdminBookingsPage } from '@/features/admin/pages/admin-bookings-page'
import { AdminCatalogPage } from '@/features/admin/pages/admin-catalog-page'
import { AdminCategoriesPage } from '@/features/admin/pages/admin-categories-page'
import { AdminReportsPage } from '@/features/admin/pages/admin-moderation-pages'
import { AdminOrdersPage } from '@/features/admin/pages/admin-orders-page'
import { AdminShopsPage } from '@/features/admin/pages/admin-shops-page'
import { renderWithProviders } from '@/test/render-with-providers'

// vi.mock is hoisted above the imports, so the mocks must be hoisted too.
const api = vi.hoisted(() => ({
  getAdminShops: vi.fn(),
  changeShopStatus: vi.fn(),
  getAdminCatalog: vi.fn(),
  hideCatalogItem: vi.fn(),
  unhideCatalogItem: vi.fn(),
  getAdminCategories: vi.fn(),
  createAdminCategory: vi.fn(),
  updateAdminCategory: vi.fn(),
  deleteAdminCategory: vi.fn(),
  getAdminBookings: vi.fn(),
  cancelAdminBooking: vi.fn(),
  getAdminOrders: vi.fn(),
  refundOrderItem: vi.fn(),
  getAdminReports: vi.fn(),
  resolveAdminReport: vi.fn(),
  suspendAdminUser: vi.fn(),
  unsuspendAdminUser: vi.fn(),
}))

vi.mock('@/features/admin/api/admin-operations-api', () => api)

function page<T>(data: T[]) {
  return {
    current_page: 1,
    data,
    first_page_url: '',
    from: 1,
    last_page: 1,
    last_page_url: '',
    links: [],
    next_page_url: null,
    path: '',
    per_page: 20,
    prev_page_url: null,
    to: data.length,
    total: data.length,
  }
}

function renderInArea(ui: ReactNode, area: StaffArea = 'admin') {
  return renderWithProviders(<StaffAreaContext.Provider value={staffAreas[area]}>{ui}</StaffAreaContext.Provider>)
}

describe('admin operations pages', () => {
  beforeEach(() => {
    Object.values(api).forEach((mock) => mock.mockReset())
  })

  it('suspends an active shop after confirmation', async () => {
    const user = userEvent.setup()
    api.getAdminShops.mockResolvedValue(
      page([
        {
          id: 3,
          type: 'seller',
          name: 'Lina Store',
          logo_url: null,
          address: null,
          status: 'approved',
          items_count: 4,
          owner: { id: 9, name: 'Lina', email: 'lina@example.com', phone: null },
          created_at: '2026-12-01T10:00:00Z',
        },
      ]),
    )
    api.changeShopStatus.mockResolvedValue(undefined)

    renderInArea(<AdminShopsPage />)

    expect(await screen.findByText('4 products')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Suspend' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Suspend' }))

    await waitFor(() => expect(api.changeShopStatus).toHaveBeenCalledWith('seller', 3, 'suspend'))
  })

  it('hides a product with a reason', async () => {
    const user = userEvent.setup()
    api.getAdminCatalog.mockResolvedValue(
      page([
        {
          id: 5,
          type: 'product',
          title: 'Fake watch',
          price: '20.00',
          currency_iso: 'EUR',
          image_url: null,
          shop_name: 'Lina Store',
          owner: null,
          hidden_at: null,
          hidden_reason: null,
          created_at: '2026-12-01T10:00:00Z',
        },
      ]),
    )
    api.hideCatalogItem.mockResolvedValue(undefined)

    renderInArea(<AdminCatalogPage />)

    await user.click(await screen.findByRole('button', { name: 'Hide' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Reason (optional)'), 'Counterfeit')
    await user.click(within(dialog).getByRole('button', { name: 'Hide' }))

    await waitFor(() => expect(api.hideCatalogItem).toHaveBeenCalledWith('product', 5, 'Counterfeit'))
  })

  it('creates a category with both names', async () => {
    const user = userEvent.setup()
    api.getAdminCategories.mockResolvedValue([])
    api.createAdminCategory.mockResolvedValue({ id: 1 })

    renderInArea(<AdminCategoriesPage />)

    await user.click(await screen.findByRole('button', { name: 'New category' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Name (English)'), 'Garden')
    await user.type(within(dialog).getByLabelText('Name (Arabic)'), 'حديقة')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(api.createAdminCategory).toHaveBeenCalledWith(
        expect.objectContaining({ nameEn: 'Garden', nameAr: 'حديقة', type: 'product', parentId: null }),
      ),
    )
  })

  it('lets only admins cancel and refund a booking', async () => {
    const booking = {
      id: 11,
      status: 'confirmed',
      service_title: 'Haircut',
      starts_at: '2026-12-20T10:00:00Z',
      ends_at: '2026-12-20T11:00:00Z',
      timezone: 'UTC',
      provider: { id: 2, name: 'Omar', email: 'omar@example.com' },
      customer: { id: 3, name: 'Lina', email: 'lina@example.com' },
      order_id: 4,
      order_status: 'paid',
      amount: 3000,
      currency_iso: 'EUR',
      cancellation_reason: null,
      can_cancel: true,
    }
    api.getAdminBookings.mockResolvedValue(page([booking]))

    const { unmount } = renderInArea(<AdminBookingsPage />, 'moderator')
    expect(await screen.findByText('Haircut')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel & refund' })).not.toBeInTheDocument()
    unmount()

    const user = userEvent.setup()
    api.cancelAdminBooking.mockResolvedValue({ refund: { amount: 3000, currency_iso: 'EUR', status: 'pending' } })
    renderInArea(<AdminBookingsPage />, 'admin')

    await user.click(await screen.findByRole('button', { name: 'Cancel & refund' }))
    const dialog = await screen.findByRole('dialog')
    // The reason is required before the booking can be cancelled.
    expect(within(dialog).getByRole('button', { name: 'Cancel & refund' })).toBeDisabled()
    await user.type(within(dialog).getByLabelText('Reason'), 'Provider no-show')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel & refund' }))

    await waitFor(() => expect(api.cancelAdminBooking).toHaveBeenCalledWith(11, 'Provider no-show'))
    expect(await screen.findByText(/is being refunded/)).toBeInTheDocument()
  })

  it('refunds a product with a required reason', async () => {
    const user = userEvent.setup()
    api.getAdminOrders.mockResolvedValue(
      page([
        {
          id: 4,
          status: 'paid',
          currency_iso: 'EUR',
          total_amount: 2000,
          platform_fee_amount: 200,
          items: [
            { id: 9, title: 'Blue lamp', kind: 'product', quantity: 1, gross_amount: 2000, status: 'paid', refundable: true, paid_out: false },
          ],
          buyer: { id: 3, name: 'Lina', email: 'lina@example.com' },
          placed_at: '2026-12-10T10:00:00Z',
          paid_at: '2026-12-10T10:00:00Z',
          created_at: '2026-12-10T10:00:00Z',
        },
      ]),
    )
    api.refundOrderItem.mockResolvedValue({ order_status: 'refunded', refund: { amount: 2000, currency_iso: 'EUR', status: 'succeeded' } })

    renderInArea(<AdminOrdersPage />)

    await user.click(await screen.findByRole('button', { name: 'Refund' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Reason'), 'Arrived broken')
    await user.click(within(dialog).getByRole('button', { name: 'Refund' }))

    await waitFor(() => expect(api.refundOrderItem).toHaveBeenCalledWith(4, 9, 'Arrived broken'))
    expect(await screen.findByText(/is being refunded/)).toBeInTheDocument()
  })

  it('hides a reported product and resolves the report', async () => {
    const user = userEvent.setup()
    api.getAdminReports.mockResolvedValue(
      page([
        {
          id: 21,
          reason: 'counterfeit',
          details: 'Fake logo',
          status: 'open',
          reporter: { id: 3, name: 'Lina', email: 'lina@example.com' },
          target: { type: 'product', id: 5, title: 'Fake watch', subtitle: null, state: 'visible' },
          handler: null,
          handled_at: null,
          resolution_note: null,
          created_at: '2026-12-10T10:00:00Z',
        },
      ]),
    )
    api.hideCatalogItem.mockResolvedValue(undefined)
    api.resolveAdminReport.mockResolvedValue(undefined)

    renderInArea(<AdminReportsPage />, 'moderator')

    await user.click(await screen.findByRole('button', { name: 'Hide item' }))
    await waitFor(() => expect(api.hideCatalogItem).toHaveBeenCalledWith('product', 5, 'Counterfeit product'))

    await user.click(screen.getByRole('button', { name: 'Resolve' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Reason (optional)'), 'Hidden as fake')
    await user.click(within(dialog).getByRole('button', { name: 'Resolve' }))

    await waitFor(() => expect(api.resolveAdminReport).toHaveBeenCalledWith(21, 'resolved', 'Hidden as fake'))
  })
})
