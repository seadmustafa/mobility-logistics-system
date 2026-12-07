# Beko Travel — website

The public Beko Travel website (TanStack Start, React 19, Tailwind 4, shadcn/ui), now connected to the Spring Boot backend in `../bus-reservation-backend`. Languages: Albanian, Italian, English and German.

It started as the Lovable site in the separate `bekotravel` project. That project is left untouched as an archive; this one is the single source from now on.

## Run it

Requires Node 20+ and the backend running on `http://localhost:8080` (dev profile, seeded data).

```bash
npm install
npm run dev        # http://localhost:3000, /api is forwarded to the backend
```

| Script | Purpose |
|---|---|
| `npm run dev` | Dev server with HMR on port 3000 |
| `npm run build` | Production build: a Node server in `.output/` |
| `npm start` | Run the production build (`node .output/server/index.mjs`) |
| `npm run typecheck` / `npm run lint` / `npm run format` | Quality checks |

## Configuration

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | API base path (default `/api/v1`, same origin) |
| `VITE_ADMIN_URL` | Where "Staff login" sends office staff until the staff panel moves into this app |
| `BACKEND_URL` | Dev server only: where `/api` is forwarded (default `http://localhost:8080`) |

`VITE_*` values end up in the browser bundle, so never put secrets in them.

In production, serve the website and the API from one domain through the same reverse proxy: `/` to this Node server and `/api` straight to Spring Boot. Send `/api` directly to the backend rather than through this server, so the backend sees each visitor's IP (its rate limits are per IP).

## How booking works

1. The visitor picks a destination, a departure and an Albanian stop. Departures, prices and free seats come from `GET /api/v1/journeys`.
2. They enter passenger names and a WhatsApp number with its country code. Email is optional.
3. `POST /api/v1/public/reservations` holds seats for 2 hours. The backend assigns the seats; boarding and drop-off stops are matched by city name against the journey's stops.
4. The confirmation page opens WhatsApp (`wa.me`) with a pre-filled message in the visitor's language. The office confirms the booking in the staff panel, which issues the ticket. Unconfirmed holds expire and the seats are released.
5. `/status` looks a booking up by reference and phone (`POST /api/v1/public/reservations/lookup`). The phone number is never put in a URL.

There is no payment: customers pay on board or at the office.

Code map:

- `src/lib/api/http.ts`: the only place that calls `fetch`; parses the backend envelope and its error codes.
- `src/lib/booking-api.ts`: the booking client.
- `src/lib/booking-data.ts`: the static network catalog used by the pickers. Its stop names must match the backend's route stop cities.
- `src/lib/booking-format.ts`: dates in Albanian time, prices, and the WhatsApp message.
- `src/lib/i18n-booking.ts`: booking texts in the four languages, merged over `i18n.tsx`.
