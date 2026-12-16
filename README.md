# Bazario

React frontend for Bazario, a marketplace for products and services, with a separate dashboard for admins and moderators. It talks to the Laravel API in the `Bazario-back` repository.

Built with React 19, TypeScript, Vite, TanStack Query, React Router, Tailwind CSS, and i18next (English, German, Arabic with right-to-left layout).

## Setup

```bash
npm install
npm run dev
```

The app runs at `http://localhost:5173`. Start the backend first (see `Bazario-back/README.md`).

Settings live in `.env`:

| Setting | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend URL, for example `http://127.0.0.1:8000` locally |
| `VITE_PUSHER_KEY`, `VITE_PUSHER_CLUSTER` | Live chat updates |
| `VITE_ENABLE_ROUTE_LAZY_LOADING` | `true` loads marketplace pages on demand |

`.env` is committed with the production API URL. Point it at your local backend while developing, but do not commit that change.

## Areas

- **Marketplace** (`/`): browse and search products and services, cart and Stripe checkout, bookings, reviews, favorites (`/account/favorites`), reports, chat, and the seller and provider workspaces under `/account`.
- **Staff dashboard** (`/admin`, `/moderator`): signed in separately from the marketplace, with an emailed code for each sign-in. The login dialog links to both. Pages: overview, users, upgrade requests, shops, products and services, categories, reports, reviews, announcements, ads, orders and refunds, bookings, payouts, team chat, profile. Admins also get settings, the audit log, and Stripe webhooks. The dashboard code loads only when visited.

Feature code lives in `src/features/<feature>/` with `api/`, `hooks/`, `components/`, `pages/`, and `types/`. Texts are in `src/lib/i18n/messages/{en,de,ar}.ts`; add every new key to all three.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest) |
| `npm run build` | Type-check and production build |
| `npm run test:e2e` | Playwright tests (run `npm run test:e2e:install` once) |

GitHub Actions runs lint, unit tests, and the build on every push and pull request (`.github/workflows/ci.yml`).
