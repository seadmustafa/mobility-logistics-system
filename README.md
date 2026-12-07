# Beko Travel — mobility logistics system

Booking platform for Beko Travel, a coach line between Albania and Italy / France.

| Folder | What it is |
|---|---|
| [`bus-reservation-backend`](bus-reservation-backend) | Spring Boot 3 REST API (Java 21, PostgreSQL 16, Flyway). Journeys, seats, reservations, tickets, check-in, reports, and the public booking endpoints. |
| [`beko-travel-web`](beko-travel-web) | Public website (TanStack Start, React 19, Tailwind). Visitors book without an account; seats are held and confirmed on WhatsApp. |
| [`bus-reservation-frontend`](bus-reservation-frontend) | Staff admin panel (React + Vite). It will move into `beko-travel-web` under `/admin`. |

## How a booking works

There is no online payment. A visitor books on the website and the backend holds the seats for 2 hours. The confirmation page opens WhatsApp with a pre-filled message to the office. Staff confirm the booking in the admin panel, which issues the ticket. If nobody confirms it in time, the hold expires and the seats go back on sale. Customers pay on board or at the office.

## Run locally

1. **Backend.** In `bus-reservation-backend`, copy `.env.example` to `.env` and fill in the two secrets. Then start PostgreSQL (`docker compose up -d postgres`, or use a local install) and run `mvn spring-boot:run`, which starts the API on port 8080 with seeded dev data. Logins: `admin`, `manager`, `user` / `development-password`.
2. **Website.** In `beko-travel-web`, run `npm install`, then `npm run dev` to serve http://localhost:3000.
3. **Admin panel (for now).** In `bus-reservation-frontend`, run `npm install`, then `npm run dev -- --port 5173`. The website's "Staff login" link points there.

Each folder's README has the details.
