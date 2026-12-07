# Bus Reservation — Frontend

The React + TypeScript web app for the bus reservation system. It talks to the Spring Boot REST API (`/api/v1`) and serves three roles: **USER**, **STORE_MANAGER** and **ADMIN**.

Stack: React 19, TypeScript (strict), Vite, React Router, TanStack Query, Zustand, React Hook Form + Zod, i18next, Vitest + Testing Library + MSW, ESLint, Prettier.

## Setup

Requires Node 20+ and a running backend (default `http://localhost:8080`).

```bash
npm install
npm run dev          # http://localhost:3000 (the backend's default CORS origin)
```

Development logins: `admin`, `manager`, `user` with password `development-password` (from the backend's dev seed). The seeded profiles have different preferred languages, so after login the UI switches to that user's language.

| Script                            | Purpose                                                   |
| --------------------------------- | --------------------------------------------------------- |
| `npm run dev`                     | Dev server with HMR                                       |
| `npm run build`                   | Type-check, then build the production bundle into `dist/` |
| `npm run preview`                 | Serve the production build locally                        |
| `npm run test`                    | Unit + integration tests (Vitest, jsdom, MSW)             |
| `npm run lint`                    | ESLint (TypeScript, React Hooks rules)                    |
| `npm run format` / `format:check` | Prettier                                                  |
| `npm run typecheck`               | `tsc` only                                                |

## Environment variables

Only public configuration lives here. Every `VITE_*` value ends up in the browser bundle, so never put secrets in it.

| Variable            | Example                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` (`.env.development`), real URL in `.env.production` or CI |

The production build is a static SPA in `dist/`. Configure your web server to fall back to `index.html` for client-side routes.

## Architecture

```
src/
  app/          App, providers (Query, i18n, auth, toasts), router, query client
  components/   ui/ (Button, Input, Select, DatePicker, Modal, ConfirmDialog, Table, Tabs, Pagination, Badge, Card, Dropdown, Skeleton)
                feedback/ (Toast, EmptyState, ErrorState, QueryState), layout/ (Sidebar, Header, selectors), forms/, common/
  features/     auth, dashboard, journeys, reservations, checkin, management, reports, settings
                (feature hooks, view-model mappers, domain components such as SeatMap, BookingFlow, TicketView)
  layouts/      AuthLayout, AppLayout
  pages/        one lazily loaded page per route
  services/     api/client.ts (the only place that calls fetch) + one service module per API area
  stores/       Zustand: UI preferences and sidebar state only
  types/        API models (mirroring the backend DTOs) and auth types
  i18n/         i18next setup and locales/{en,sq,it,fr}/*.json
  utils/        formatting (dates, currency) and error mapping
```

Main ideas:

- **The backend is the source of truth.** The UI never decides seat availability, reservation status or permissions on its own. Guards such as `RoleRoute`, `PermissionGuard` and `canOfferCancellation` only shape the UX. The API enforces the real rules.
- **Server state lives in TanStack Query.** Keys are centralised in `constants/queryKeys.ts`, and mutations invalidate the affected groups. Zustand holds only the theme, the language and the sidebar state.
- **API models stay separate from view models.** Mappers such as `features/journeys/mappers.ts` and `features/reservations/mappers.ts` turn API payloads into what components render.

### Authentication

`AuthProvider` exposes `useAuth()`, which provides `user`, `isAuthenticated`, `isLoading`, `login()`, `logout()`, `hasRole()` and `hasPermission()`. Routes are protected by `ProtectedRoute`, `PublicRoute` and `RoleRoute`. Unknown routes go to `/404` and forbidden ones to `/403`.

- Roles and permissions always come from `GET /auth/me`. Nothing about identity is read from storage.
- The access token is kept in memory only. The rotating refresh token is persisted so a page reload keeps you signed in. Only `services/auth/tokenStorage.ts` knows where tokens live, so moving to an httpOnly cookie later is a local change.
- **Expired access token:** the HTTP client refreshes it transparently. Concurrent refreshes share one request, and refreshes are serialized across tabs with the Web Locks API. This matters because the backend revokes every session when a rotated refresh token is reused.
- **Unrecoverable 401:** the session is cleared and the user is sent back to `/login`.
- **Adding Google sign-in later** only needs another `authService` method that ends with `tokenStorage.setTokens(...)`.

### Reservation flow and seat conflicts

`JourneyDetailsPage` shows the details card plus `BookingFlow`, which runs four steps in one page: seats → passengers → summary → confirmation.

- The `SeatMap` is built only from `GET /journeys/{id}/seats`. Only seats the backend reports as `AVAILABLE` can be selected, and every seat has a text label, not just a color.
- **On `409 SEAT_ALREADY_RESERVED`:** the UI says "Seat 1A is no longer available. Please select another seat.", refetches the seat map, drops the taken seats from the selection, and goes back to seat selection.
- **Confirmation:** the screen is rendered only from a successful API response, never optimistically.
- **Total price:** the summary shows an estimate. The backend calculates the total that is actually charged.

### Internationalization

There are four languages: English (`en`, default), Albanian (`sq`), Italian (`it`) and French (`fr`). Each has ten namespaces (`common`, `auth`, `dashboard`, `journeys`, `reservations`, `checkin`, `management`, `reports`, `settings`, `errors`).

- All user-facing strings use translation keys.
- Zod messages are translation keys as well, so validation errors are localized too.
- Backend error codes map to `errors:<CODE>`. If a code is unknown, the backend's own localized message is shown instead. The client also sends `Accept-Language`.
- The chosen language is saved locally and in the user's profile, and is applied on login.
- Dates and currency go through `utils/format.ts` (`Intl` with the active locale). The currency always comes from the API.
- A test (`src/test/unit/i18n.test.ts`) fails if any language is missing a key.

### Theme

LIGHT, DARK and SYSTEM are supported.

- Colors are design tokens (CSS variables) in `styles/tokens.css`. Dark mode overrides them under `[data-theme='dark']`. Components never use raw colors.
- SYSTEM follows `prefers-color-scheme` live.
- The preference is saved locally and in the user's profile.

### Responsive design and accessibility

- **Desktop:** fixed sidebar. **Phones and tablets (≤ 960px):** off-canvas drawer.
- Tables turn into stacked cards on narrow screens (pure CSS using `data-label`). The seat map shrinks to fit a phone.
- Semantic landmarks and a skip link.
- Keyboard support: dialogs trap focus, tabs use arrow keys, menus use the menu-button pattern.
- Visible focus rings, `aria-live` regions for results and toasts, labelled form controls with error descriptions, and support for `prefers-reduced-motion`.
- The ticket is printable (`@media print`).

## Testing

`npm run test` runs 51 tests:

- **Authentication:** login, invalid credentials, required fields, protected routes, redirect away from `/login`, logout.
- **Authorization:** each role's navigation; USER and STORE_MANAGER are blocked from management; ADMIN sees all management tabs; 404 page.
- **Journeys:** search with query parameters, empty state, details with stops, unknown journey, selecting only available seats.
- **Reservations:**
  - passenger validation and the summary
  - successful booking
  - **seat conflict:** the alert appears, the seat map refreshes and no confirmation is shown
  - other backend rejections never produce a confirmation
  - cancellation: confirm, dismiss, and a refusal from the backend
  - the ticket and its QR code; reservation list tabs
- **Check-in:** lookup and check-in, backend refusal, and USER is blocked.
- **Settings:** language and theme switching, persistence, and the language switcher on the login page.
- **Units:** formatting, error mapping, check-in input parsing, the cancellation hint, and translation key parity.

The tests render the real route tree (guards, layout, lazy pages) against an in-memory MSW backend (`src/test/server.ts`).

## Backend follow-ups worth considering

A few UX details are limited by the current API:

- `ReservationSummary` doesn't include seat numbers, so reservation cards can't show the seat. The detail page and the ticket do show it.
- There is no `cancellable` flag on reservations. The UI offers "Cancel" when it looks possible, and the backend's `CANCELLATION_DEADLINE_PASSED` response is explained if it refuses.
- The store manager dashboard shows passengers and check-ins per store, not per journey, because the API has no per-journey check-in count yet.
- Forgot-password is only a UI notice. There is no reset endpoint yet.
- Rapid profile updates use optimistic locking on the backend. The UI serializes its own profile writes to avoid `409`s.
