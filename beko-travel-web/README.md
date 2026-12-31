# Beko Travel — website and staff panel

The single Beko Travel frontend: the public website (TanStack Start, React 19, Tailwind 4, shadcn/ui) and, under `/admin`, the staff panel. Both talk to the Spring Boot backend in `../bus-reservation-backend`.

| URL | What | Languages |
|---|---|---|
| `/` | Public website and booking | Albanian, Italian, English, German |
| `/blog` | Travel guides: «A day in …» for every stop abroad (`src/lib/city-guides`) | Albanian, Italian, English, German |
| `/admin` | Staff panel: dashboard, journeys, reservations and website holds, check-in, management, reports | English, Albanian, Italian, French |

## Run it

Requires Node 20+ and the backend running on `http://localhost:8080` (dev profile, seeded data).

```bash
npm install
npm run dev        # http://localhost:3000 (site) and http://localhost:3000/admin (staff)
```

Staff login (dev data): `admin` or `manager`, both with the password `development-password`.

| Script | Purpose |
|---|---|
| `npm run dev` | Dev server with HMR on port 3000 |
| `npm run build` | Production build: a Node server in `.output/` |
| `npm start` | Run the production build (`node .output/server/index.mjs`) |
| `npm run test` | Staff panel and booking-catalog tests (Vitest, Testing Library, MSW) |
| `npm run typecheck` / `npm run lint` / `npm run format` | Quality checks |

## Configuration

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | API base path (default `/api/v1`, same origin) |
| `BACKEND_URL` | Dev server only: where `/api` is forwarded (default `http://127.0.0.1:8080`) |

`VITE_*` values end up in the browser bundle, so never put secrets in them.

In production, serve the website and the API from one domain through the same reverse proxy: `/` to this Node server and `/api` straight to Spring Boot. Send `/api` directly to the backend rather than through this server, so the backend sees each visitor's IP (its rate limits are per IP).

## How booking works

1. The visitor picks a destination, a travel day and an Albanian stop. The day picker shows the chosen day with the day before and after (each with its fare) and a month calendar on demand; the departure of the day is then picked automatically. Departures, prices and free seats come from `GET /api/v1/journeys?origin=…&destination=…`, which also returns when the coach leaves the traveller's own stop and reaches their drop-off (`boardingTime`, `dropOffTime`). A line runs for 34 hours, so dates and times are always shown at the traveller's stops.
2. They enter passenger names and a WhatsApp number with its country code. Email is optional.
3. `POST /api/v1/public/reservations` holds seats for 2 hours. The backend assigns the seats; boarding and drop-off stops are matched by city name against the journey's stops.
4. The confirmation page opens WhatsApp (`wa.me`) with a pre-filled message in the visitor's language. The office confirms the booking in the staff panel, which issues the ticket. Unconfirmed holds expire and the seats are released.
5. `/status` looks a booking up by reference and phone (`POST /api/v1/public/reservations/lookup`). The phone number is never put in a URL. Once the office has recorded the payment, the visitor can download the ticket with the fiscal invoice as a PDF there.
6. Every page change sends an anonymous page view (`POST /api/v1/public/visits`, path only, no cookies) for the visitor statistics on the admin dashboard.

There is no payment: customers pay on board or at the office.

## Photos

The destination postcards and city guides load their photos straight from the image CDNs at the size
they are shown: ready-made Wikimedia thumbnails (500 px, 960 px for retina; standard widths are cached,
unlike `Special:FilePath`, which redirects and served 960 px to every card) and Unsplash crops in
WebP/AVIF. The cards near the centre load first and the rest of the line is prefetched once the carousel is
on screen. The riviera hero has an 800 px WebP for normal screens and the 1600 px one for retina.

## Staff panel (`/admin`)

The staff panel was a separate React app (`bus-reservation-frontend`). It now lives in `src/admin` and is mounted by one client-only route, `src/routes/admin.$.tsx`:

- **Separate bundle.** It is lazy-loaded, so website visitors never download it. It keeps its own React Router (basename `/admin`), i18next, Zustand stores and stylesheet.
- **Isolated styles.** Its CSS is scoped to the `.admin-app` wrapper by `postcss.config.js`, so it can't leak into the website, and the website's styles can't change the panel.
- **No website chrome.** The root layout hides the site's header, footer and widgets on `/admin`.
- **Same-origin API calls.** It calls `/api/v1` on the same origin as the website, so no CORS setup is needed.
- **Albanian time.** Times are shown in `Europe/Tirane`, the same as on the website, whatever the browser's time zone.

How staff handle website bookings:

1. **Dashboard:** the "Waiting for confirmation" card opens the reservations list filtered to `PENDING`.
2. **Reservations list:** each row shows the customer, the source (website, office or customer account), the passenger's own stops and how long the hold lasts.
3. **Reservation detail:** shows who booked, with a WhatsApp link to reply and their notes. Staff can **Confirm booking** (issues the ticket), **Extend hold**, or **Release seats**.
4. **Payment:** when the customer pays on board or at the office, staff click **Paid in cash** or **Paid by card**. That issues the fiscal invoice; **Print ticket (PDF)** then prints the ticket with the invoice.

The admin dashboard also shows **website visitors**: today, the last 10 days, the last 30 days, countries, pages and devices.

Code map:

- `src/lib/api/http.ts`: the only place that calls `fetch`; parses the backend envelope and its error codes.
- `src/lib/booking-api.ts`: the booking client.
- `src/lib/booking-data.ts`: the static network catalog used by the pickers. Its stop names must match the backend's route stop cities; `booking-data.test.ts` checks the Italy line against the backend's Flyway script.
- `src/lib/booking-format.ts`: dates in Albanian time, prices, and the WhatsApp message.
- `src/lib/i18n-booking.ts`: booking texts in the four languages, merged over `i18n.tsx`.
- `src/admin/`: the staff panel (`AdminApp.tsx` is its entry; tests next to the code and in `src/admin/test`).
