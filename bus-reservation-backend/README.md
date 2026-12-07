# Bus Reservation Backend

REST API for the bus ticket reservation system: a Spring Boot 3 modular monolith on PostgreSQL. The React frontend uses it.

- Java 17, Spring Boot 3.5, Spring Security 6 (JWT), Spring Data JPA / Hibernate, PostgreSQL 16, Flyway
- OpenAPI UI: `http://localhost:8080/swagger-ui.html` (spec: `/v3/api-docs`)
- Health: `http://localhost:8080/actuator/health`

## Quick start

```bash
cp .env.example .env            # then set real local secrets
docker compose up --build       # postgres + backend (dev profile, seeded data)
docker compose --profile tools up -d pgadmin   # optional pgAdmin on :5050
```

You can also run it without Docker, with a local PostgreSQL:

```bash
export DATABASE_URL=jdbc:postgresql://localhost:5432/busreservation DATABASE_USERNAME=... DATABASE_PASSWORD=...
mvn spring-boot:run             # 'dev' is the default profile
```

### Development accounts (dev profile only)

The `DevDataSeeder` creates these on an empty database. It only runs with `spring.profiles.active=dev` and `app.seed.enabled=true`.

| Username  | Role          | Notes                                     |
|-----------|---------------|-------------------------------------------|
| `admin`   | ADMIN         |                                           |
| `manager` | STORE_MANAGER | assigned to stores `SHK` and `TIR`        |
| `user`    | USER          | owns one sample reservation               |

Password: the value of `APP_SEED_PASSWORD` (default `development-password`). The seeder also creates the Beko Travel network: offices `SHK`, `TIR` and `DUR`, five buses, the placeholder Albania ↔ France line in both directions (`FR-OUT`, `FR-RET`), six weeks of weekly departures on it and on the real Italy line (`DUR-VTM`, `VTM-DUR`, created by Flyway `V14`, Mondays/Thursdays and Wednesdays/Saturdays at 18:00), one confirmed reservation and one website hold waiting for confirmation. One extra departure leaves ~3 hours after startup, so you can test check-in right away. Departure days, fares and the France times are placeholders. On an existing dev database the seeder adds nothing else, but it tops up the weekly timetable on every start, so there are always six weeks of upcoming departures. It also retires the old placeholder Italy routes (`IT-OUT`, `IT-RET`) of earlier dev databases: their upcoming departures are cancelled and the routes deactivated.

## Configuration

| Variable | Purpose |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `dev` / `test` / `prod` |
| `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` | PostgreSQL connection |
| `JWT_SECRET` | HS256 key, **≥ 32 bytes**; startup fails otherwise |
| `JWT_EXPIRATION` / `JWT_REFRESH_EXPIRATION` | ISO-8601 durations (default `PT15M` / `P7D`) |
| `TICKET_SIGNING_SECRET` | HMAC key for QR payloads, ≥ 32 bytes |
| `CORS_ALLOWED_ORIGINS` | comma-separated list; `*` is refused at startup |
| `BUSINESS_TIMEZONE` | zone for date filters and public numbers (default `Europe/Tirane`) |
| `LOGIN_MAX_FAILED_ATTEMPTS` / `LOGIN_LOCK_DURATION` | brute-force protection (default 5 / `PT15M`) |
| `SWAGGER_ENABLED` | prod only; Swagger is disabled in prod unless this is `true` |

Booking rules live under `app.booking` in `application.yml`: max seats per reservation, booking cut-off (30 min), customer cancellation deadline (24 h), and when check-in opens (24 h before departure).

| Variable | Purpose |
|---|---|
| `BOOKING_HOLD_DURATION` | how long a website booking holds its seats (default `PT2H`) |
| `BOOKING_MAX_ACTIVE_HOLDS_PER_PHONE` | unconfirmed holds allowed per phone number (default 2) |
| `PUBLIC_RESERVATIONS_PER_IP_PER_HOUR` / `PUBLIC_LOOKUPS_PER_IP_PER_HOUR` | rate limits of the public endpoints (default 10 / 60) |

The prod profile takes every secret and URL from the environment, logs structured ECS JSON, and runs Flyway with `ddl-auto=validate`.

## Architecture

```
auth/        login, refresh rotation, logout, JWT filter, security config
user/ role/ permission/   users, RBAC reference data
store/       stores + StoreAccessService (store-level authorization, single source of truth)
bus/         buses, configurable seat layouts
route/       routes and ordered stops
journey/     scheduling rules, public search, seat availability
reservation/ reservations, passengers, seat assignments, policies
ticket/      tickets + signed QR payloads
checkin/     check-in
report/      aggregate SQL reports
audit/       audit trail
common/      response envelope, error codes, i18n, pagination, config, seed data
```

Controllers only validate DTOs, call one service, and wrap the result. Business rules live in dedicated policies (`ReservationPolicy`, `CancellationPolicy`, `CheckInPolicy`, `ReservationAccessPolicy`, `JourneyValidationService`). JPA entities never leave the service layer.

### Double-booking protection

1. `POST /reservations` locks the journey row first (`SELECT … FOR UPDATE`). Reservation creation, cancellation and journey status changes for one journey therefore run one at a time.
2. Seat availability is checked **after** the lock is taken.
3. The partial unique index `uq_reservation_seats_active (journey_id, seat_id) WHERE released_at IS NULL` is the final guarantee. If it is ever violated, the API returns **409 `SEAT_ALREADY_RESERVED`**, never a 500.
4. Cancelling a reservation sets `released_at`. The seat becomes free again, and the history row stays for auditing.

`DoubleBookingConcurrencyIntegrationTest` sends 8 parallel HTTP requests for the same seat. Exactly one gets 201; the rest get 409. A second check inserts directly into the database, bypassing the services, to show the index alone refuses the duplicate.

### Website bookings (no account, no payment)

Visitors book on the public website without an account:

1. `POST /api/v1/public/reservations` creates a **PENDING hold**: the server assigns free seats (front to back, so a group sits together), stores the contact name and WhatsApp number, and holds the seats until `expiresAt`. The hold lasts `BOOKING_HOLD_DURATION` (2 h), never past the booking cut-off. Seat holds use the same journey lock and unique index as every other reservation.
2. The website then opens WhatsApp (click-to-chat) with a pre-filled message to the office. No ticket exists yet.
3. Staff confirm the hold in the admin panel: `POST /api/v1/reservations/{id}/confirm` makes it **CONFIRMED** and issues the ticket and QR code. `POST /api/v1/reservations/{id}/extend-hold` gives the customer more time; `POST /api/v1/reservations/{id}/cancel` releases it.
4. Holds nobody confirms are moved to **EXPIRED** by `HoldExpiryJob` (every minute) and their seats are released.

The visitor checks the status with `POST /api/v1/public/reservations/lookup` (`reservationNumber` + `phone`, kept out of URLs and access logs); a wrong phone number answers 404 like an unknown reservation. Abuse guards: an international phone number is required, at most `BOOKING_MAX_ACTIVE_HOLDS_PER_PHONE` unconfirmed holds per number, and per-IP rate limits (in memory, single instance). Unconfirmed holds are not counted as revenue in reports.

Notifications go through the `ReservationNotifier` port. The default implementation only logs, because the customer starts the WhatsApp conversation; a WhatsApp Business API or SMS implementation can be added as a `@Primary` bean without touching the booking flow.

## API conventions

- All endpoints are under `/api/v1`. Timestamps are ISO-8601 UTC.
- Success envelope: `{ "success": true, "data": …, "message": null, "error": null, "timestamp": … }`.
- Error envelope: `{ "success": false, "data": null, "error": { "code", "message", "details": [] }, "timestamp" }`.
  `code` is stable (see `ErrorCode`). `message` is a default text localized via `Accept-Language` (`sq`, `en`, `it`, `fr`).
- Paginated data: `{ items, page, size, totalElements, totalPages }`. Defaults are `page=0`, `size=20`, with `size ≤ 100`. `sort=field,asc|desc` only works on whitelisted fields.
- Status codes: 400 validation · 401 auth · 403 permission/ownership · 404 · 409 conflicts (seat taken, duplicates, concurrent edits) · 422 business-rule violations · 423 account locked.

## Endpoint security matrix

Every rule below is enforced in code: `@PreAuthorize` handles permissions, and services handle ownership and store scope.

| Endpoint | Access |
|---|---|
| `POST /auth/login`, `/auth/refresh`, `/auth/register` | PUBLIC |
| `POST /auth/logout`, `GET /auth/me`, `GET/PUT /users/me`, `POST /users/me/password` | authenticated |
| `GET /journeys`, `/journeys/{id}`, `/journeys/{id}/seats` | PUBLIC |
| `GET /journeys/managed` | ADMIN · STORE_MANAGER (own stores) |
| `POST /journeys`, `PUT /journeys/{id}`, `PATCH /journeys/{id}/status`, `POST /journeys/{id}/cancel` | ADMIN |
| `POST /public/reservations`, `POST /public/reservations/lookup` | PUBLIC (rate limited) |
| `POST /reservations` | USER (for self) · STORE_MANAGER (own stores, walk-in or customer) · ADMIN |
| `POST /reservations/{id}/confirm`, `POST /reservations/{id}/extend-hold` | STORE_MANAGER (own stores) · ADMIN |
| `GET /reservations` | USER (own) · STORE_MANAGER (own stores) · ADMIN (all) |
| `GET /reservations/{id}`, `GET /reservations/{id}/ticket`, `POST /reservations/{id}/cancel` | OWNER · STORE_MANAGER (own stores) · ADMIN |
| `POST /checkins`, `GET /checkins/{ticketNumber}` | STORE_MANAGER (own stores) · ADMIN |
| `GET /stores`, `GET /stores/{id}` | STORE_MANAGER (assigned) · ADMIN |
| `POST/PUT/PATCH /stores…` | ADMIN |
| `GET /buses…` | STORE_MANAGER (own stores) · ADMIN |
| `POST/PUT/PATCH /buses…`, seats | ADMIN |
| `GET /routes…` | authenticated (ROUTE_VIEW) |
| `POST/PUT/PATCH /routes…`, stops | ADMIN |
| `GET /reports/reservations`, `/reports/journeys`, `/reports/seat-utilization` | ADMIN |
| `GET /reports/store` | STORE_MANAGER (own stores) · ADMIN |
| `/admin/users/**` | ADMIN (cannot change own role/status) |
| `/admin/audit-logs/**` | ADMIN |

### Authentication details

- Passwords are hashed with BCrypt (strength 12). Hashes, passwords and tokens are never returned, logged or audited.
- The access JWT (HS256, 15 min) carries only the user id. Each request reloads the user, roles and status, so deactivation and role changes take effect immediately.
- Refresh tokens are opaque random values stored as SHA-256 hashes, and they rotate on every use. If a revoked token is reused, all of that user's sessions are revoked.
- Logout revokes the refresh token (or all sessions). The short-lived access token expires on its own.
- Brute-force protection: unknown users and wrong passwords both return `INVALID_CREDENTIALS`, with timing equalized. After N consecutive failures the account is locked temporarily.

## Testing

```bash
mvn verify      # unit + integration tests; integration tests start PostgreSQL 16 via Testcontainers
```

Without Docker, point the integration tests at an empty PostgreSQL database instead:

```bash
TEST_DATABASE_URL=jdbc:postgresql://localhost:5432/busreservation_test \
TEST_DATABASE_USERNAME=postgres TEST_DATABASE_PASSWORD=... mvn verify
```

The tests run against real PostgreSQL on purpose, not H2. They depend on partial indexes, row locks and `timestamptz` behavior.

## Database

Flyway migrations live in `src/main/resources/db/migration` (`V1`–`V14`). Never edit an applied migration; add a new one.

`V14` is reference data: the Durrës ↔ Ventimiglia line (`DUR-VTM` and `VTM-DUR`) from the operator's driving and rest timetable. Both directions leave at 18:00 and arrive at 04:35 two days later; each stop has its arrival and departure offset. Border crossings and driver changes are not stops. The website's stop catalog (`beko-travel-web/src/lib/booking-data.ts`) is checked against this script by a test. Operational entities are soft-deactivated through their status. Reservations, seat assignments, tickets and audit logs are never deleted.

Two tables go beyond the spec's list, each for a specific reason:

- `refresh_tokens` makes logout and token rotation revocable on the server.
- `users.failed_login_attempts` / `locked_until` support brute-force protection.

## Extension points (not in the MVP)

- **OAuth providers:** add another authentication path that issues the same tokens.
- **Automatic WhatsApp/SMS messages:** implement `ReservationNotifier` (see website bookings).
- **DRIVER role:** add the row in `roles` plus its permission mappings.
