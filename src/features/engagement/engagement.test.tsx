import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { FavoriteButton } from '@/features/engagement/components/favorite-button'
import { ReportButton } from '@/features/engagement/components/report-button'
import { ReviewsSection } from '@/features/engagement/components/reviews-section'
import { readCatalogSearch, withCatalogSearch } from '@/features/engagement/lib/catalog-search'
import { renderWithProviders } from '@/test/render-with-providers'
import { useAuthStore } from '@/stores/auth-store'
import { useUiStore } from '@/stores/ui-store'

const api = vi.hoisted(() => ({
  getReviews: vi.fn(),
  saveReview: vi.fn(),
  deleteReview: vi.fn(),
  reportContent: vi.fn(),
  getFavorites: vi.fn(),
  getFavoriteIds: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
}))

vi.mock('@/features/engagement/api/engagement-api', () => api)

function signIn() {
  useAuthStore.setState({
    session: { token: 't', roles: ['customer'], user: { id: 5, name: 'Lina', email: 'lina@example.com', phone: null, age: null } },
    isAuthenticated: true,
    isBootstrapping: false,
  })
}

function signOut() {
  useAuthStore.setState({ session: null, isAuthenticated: false, isBootstrapping: false })
}

describe('catalog search params', () => {
  it('reads filters from the URL and ignores invalid values', () => {
    expect(readCatalogSearch(new URLSearchParams('q=lamp&min_price=10&max_price=abc&sort=bogus'))).toEqual({
      q: 'lamp',
      minPrice: 10,
      maxPrice: undefined,
      sort: 'newest',
    })
  })

  it('writes filters, keeps the category, and resets the page', () => {
    const next = withCatalogSearch(new URLSearchParams('category=3&page=4&q=old'), {
      q: '',
      maxPrice: 50,
      sort: 'price_asc',
    })

    expect(next.toString()).toBe('category=3&max_price=50&sort=price_asc')
  })
})

describe('engagement components', () => {
  beforeEach(() => {
    Object.values(api).forEach((mock) => mock.mockReset())
    useUiStore.setState({ isLoginDialogOpen: false })
    signOut()
  })

  it('asks guests to sign in before saving a favorite', async () => {
    const user = userEvent.setup()
    renderWithProviders(<FavoriteButton type="product" id={3} />)

    await user.click(screen.getByRole('button', { name: 'Save to favorites' }))

    expect(useUiStore.getState().isLoginDialogOpen).toBe(true)
    expect(api.addFavorite).not.toHaveBeenCalled()
  })

  it('saves a favorite for a signed-in user and fills the heart', async () => {
    const user = userEvent.setup()
    signIn()
    // After saving, the backend lists the product.
    api.getFavoriteIds.mockResolvedValueOnce({ product: [], service: [] }).mockResolvedValue({ product: [3], service: [] })
    api.addFavorite.mockResolvedValue(undefined)

    renderWithProviders(<FavoriteButton type="product" id={3} />)
    await user.click(await screen.findByRole('button', { name: 'Save to favorites' }))

    expect(await screen.findByRole('button', { name: 'Remove from favorites' })).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(api.addFavorite).toHaveBeenCalledWith('product', 3))
  })

  it('lets a buyer rate an item', async () => {
    const user = userEvent.setup()
    signIn()
    const summary = { average: 4, count: 1, distribution: { 5: 0, 4: 1, 3: 0, 2: 0, 1: 0 } }
    const emptyPage = { current_page: 1, last_page: 1, data: [], total: 0 }
    api.getReviews.mockResolvedValue({ summary, reviews: emptyPage, can_review: true, my_review: null })
    api.saveReview.mockResolvedValue({ id: 1 })

    renderWithProviders(<ReviewsSection type="product" id={3} />)

    expect(await screen.findByText('1 review')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: '4 stars' }))
    await user.type(screen.getByLabelText('Comment (optional)'), 'Great lamp')
    await user.click(screen.getByRole('button', { name: 'Save review' }))

    await waitFor(() => expect(api.saveReview).toHaveBeenCalledWith('product', 3, { rating: 4, comment: 'Great lamp' }))
  })

  it('hides the review form from people who did not buy the item', async () => {
    api.getReviews.mockResolvedValue({
      summary: { average: null, count: 0, distribution: {} },
      reviews: { current_page: 1, last_page: 1, data: [], total: 0 },
      can_review: false,
      my_review: null,
    })

    renderWithProviders(<ReviewsSection type="service" id={8} />)

    expect(await screen.findByText('No reviews yet.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save review' })).not.toBeInTheDocument()
  })

  it('sends a report with a reason', async () => {
    const user = userEvent.setup()
    signIn()
    api.reportContent.mockResolvedValue({ success: 1 })

    renderWithProviders(<ReportButton type="product" id={3} />)
    await user.click(screen.getByRole('button', { name: 'Report' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('radio', { name: 'Counterfeit product' }))
    await user.type(within(dialog).getByLabelText('Details (optional)'), 'Fake logo')
    await user.click(within(dialog).getByRole('button', { name: 'Send report' }))

    await waitFor(() =>
      expect(api.reportContent).toHaveBeenCalledWith({ type: 'product', id: 3, reason: 'counterfeit', details: 'Fake logo' }),
    )
    expect(await within(dialog).findByText('Thank you. Our team will look into it.')).toBeInTheDocument()
  })
})
