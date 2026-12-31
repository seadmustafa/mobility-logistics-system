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

Password: the value of `APP_SEED_PASSWORD` (default `development-password`). The seeder also creates offices `SHK`, `TIR` and `DUR`, the fleet — two Mercedes Sprinter Transfer 45 shuttles with 17 seats each (`AA-201-BK` on the Italy line, `AA-202-BK` on the France line) — and six weeks of daily departures at 18:00 on both lines (Italy `DUR-VTM` / `VTM-DUR` from Flyway `V14`, France `TIR-ROA` / `ROA-TIR` from `V15`), one confirmed reservation and one website hold waiting for confirmation. One extra departure leaves ~3 hours after startup, so you can test check-in right away. The France times are estimates; fares are the real ones (see Fares below). On an existing dev database the seeder adds nothing else, but it tops up the weekly timetable on every start, so there are always six weeks of upcoming departures. It also retires the old placeholder routes (`IT-OUT`, `IT-RET`, `FR-OUT`, `FR-RET`) of earlier dev databases: their upcoming departures are cancelled and the routes deactivated. The same happens to the 52-seat coaches and the 16-seat minibus of earlier dev databases: their upcoming departures are cancelled (with their bookings), the vehicles are deactivated and the timetable is refilled on the shuttles.

A trip lasts up to 34 h 35 min, so two shuttles cannot each be on only one departure at a time with daily departures in both directions. `app.fleet.allow-overlapping-trips` (`FLEET_ALLOW_OVERLAPPING_TRIPS`, default `true`) therefore lets one vehicle be planned on overlapping departures: each departure keeps its own 17-seat plan, and the office decides which van drives. Set it to `false` to reject overlapping departures per vehicle again.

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
| `INITIAL_ADMIN_USERNAME` / `_EMAIL` / `_PASSWORD` | creates the first ADMIN on an empty production database at start-up (password ≥ 12 characters); remove the password afterwards. `deploy/install.sh` sets and removes it |
| `SERVER_ADDRESS` / `SERVER_PORT` | bind address and port (production: `127.0.0.1`, behind nginx) |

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

## Website visitors

The website sends `POST /api/v1/public/visits {path, referrer}` on every page change (no cookies). The backend:

- ignores bots, link previews, scripts and `/admin` pages;
- stores the IP **anonymized** (IPv4 `a.b.c.0`, IPv6 first 48 bits) and counts visitors with a hash that is salted per day, so a person cannot be followed across days (Albanian Law No. 124/2024 on personal data, GDPR-aligned);
- finds the **country**: from a trusted proxy header when `ANALYTICS_COUNTRY_HEADER` is set (`CF-IPCountry` behind Cloudflare), else from the free **DB-IP "IP to Country Lite"** database. Download the monthly CSV from https://db-ip.com/db/download/ip-to-country-lite (CC BY 4.0, credit DB-IP), and point `GEOIP_CSV` at it (`.csv` or `.csv.gz`). It is imported in the background at start-up, once per file;
- deletes page views after `ANALYTICS_RETENTION` (default 400 days).

`GET /api/v1/reports/visitors` (ADMIN) returns today, the last 10 days (one entry per day), the last 30 days, countries, top pages and devices. Visitors are counted per day, so multi-day totals add up daily visitors.

## Vehicles and seat layouts

A bus's seats are data (row, column, position, ACTIVE/BLOCKED). They come from a regular grid (`layout`), from a
ready-made vehicle (`layoutPreset`), or are added one by one. `capacity` is the number of seats that can be sold:
BLOCKED seats do not count.

`SPRINTER_TRANSFER_45` is the fleet's minibus as Beko Travel runs it, left-hand drive, seen from above with the
front on top:

```
 [DRIVER]            [ 1 ]      cab
 [ 2 ][ 3 ]          [DOOR]
 [ 4 ][ 5 ]          [ 6 ]
   …                   …        rows 3-6: two on the left, one on the right
 [16 ][17 ]
 [       LUGGAGE        ]
```

17 seats; the back of the vehicle is for luggage. The staff panel draws the map as the vehicle (driver
front-left, sliding door on the right).

## Timetable: departures created every week

`TimetableJob` runs every Thursday at 14:50 Central European Time (and once at start-up) and creates the
departures of the next 14 days from `app.timetable` (`TimetableProperties`): every day at 18:00 Albanian time
on DUR-VTM / VTM-DUR (70 €) and TIR-ROA / ROA-TIR (120 €), the arrival coming from the route's last stop.
A departure that already exists (same route and time, not cancelled) is skipped, so the week created by the
previous run stays as it is and the next one is added. Each departure goes through `JourneyService.create`.

| Variable | Default | Purpose |
|---|---|---|
| `TIMETABLE_ITALY_VEHICLE`, `TIMETABLE_FRANCE_VEHICLE` | empty | registration of each line's vehicle; empty: the vehicle of the line's latest departure |
| `TIMETABLE_OFFICE` | empty | office code; empty: the office of the latest departure, or the only active office |
| `TIMETABLE_DAYS_AHEAD` | 14 | days covered by every run |
| `TIMETABLE_CRON` / `TIMETABLE_ZONE` | `0 50 14 * * THU` / Europe/Paris | when it runs |
| `TIMETABLE_ENABLED` | true | off in tests |

Times: the Italy line follows the drivers' timetable (Ventimiglia / Durrës at 04:35 two days later). The
France line's stop times are estimates; since V20 the trip takes 4 hours more (Roanne / Tiranë at 04:40 two
days later).

## Payments, fiscal receipts and the ticket PDF

Customers pay on board or at the office. Staff then record the payment (`POST /api/v1/reservations/{id}/payment {"method": "CASH" | "CARD"}`, permission `PAYMENT_RECORD`), which issues the fiscal receipt required by Law No. 87/2019 and Instruction No. 16/2020:

- gap-free number per year and cash register: `<n>/<year>/<TCR>`;
- seller NIPT, name and address, business unit, cash register (TCR), operator and software codes;
- VAT split: prices include VAT, default 21% (`FISCAL_VAT_RATE`). By default the VAT is 21% of the price paid (`FISCAL_VAT_ON_GROSS=true`: €70 = €55.30 + €14.70 VAT); `false` extracts it from the price (€57.85 + €12.15). Confirm both with your accountant. Also the currency and the EUR→ALL rate;
- **NSLF (IIC)**: `NUIS|IssueDateTime|InvOrdNum|BusinUnitCode|TCRCode|SoftCode|TotPrice` signed with SHA256withRSA using the AKSHI fiscal certificate, MD5 of the signature (32 hex);
- **NIVF (FIC)** and the verification QR code (`https://efiskalizimi-app.tatime.gov.al/invoice-check/#/verify?iic=…&tin=…&crtd=…&ord=…&bu=…&cr=…&sw=…&prc=…`).

`GET /api/v1/reservations/{id}/ticket.pdf` (staff, or the customer's own account) and `POST /api/v1/public/reservations/ticket {reservationNumber, phone}` (website) return the printable ticket: one A4 page per passenger with the seat, the trip at the passenger's stops and the boarding QR code, and the fiscal invoice. The PDF is generated without external libraries (`common/pdf`, QR codes by the MIT-licensed Nayuki library, vendored). The header carries the Beko Travel logo (`src/main/resources/pdf/logo.jpg`) and the seller's NIPT (`FISCAL_SELLER_NUIS`, default `M66524002U`). The e-Fiskalizimi codes (business unit, TCR, operator, software) are printed only once set.

The boarding QR code is a link to the staff panel's check-in page, `<website>/admin/check-in?qr=<ticket>.<signature>`: any phone camera opens the check-in with the ticket looked up (after signing in), and the panel's "Scan QR" reads it with the camera too. `<website>` is `PUBLIC_SITE_URL` (production default `https://bekotravel.al`; empty: the first entry of `CORS_ALLOWED_ORIGINS`, i.e. localhost in development).

Going live with fiscalization (keep `FISCAL_ENABLED=false` until then; receipts are printed "JO FISKALE"):

1. Register the business unit, cash register (TCR), operators and the software on e-Fiskalizimi and get the codes.
2. Get the fiscal certificate (`.p12`) from AKSHI; set `FISCAL_CERTIFICATE_PATH` / `FISCAL_CERTIFICATE_PASSWORD` and the `FISCAL_*` codes.
3. Implement `FiscalizationGateway` against the CIS (`RegisterInvoiceRequest`, signed SOAP) or a certified provider's API. Until then signed receipts stay `PENDING` and must be fiscalized within 48 hours.
4. Check the NSLF and the QR link against the tax administration's **test** environment and confirm the VAT treatment with your accountant.

### Selling at the counter

`POST /api/v1/reservations/sale {"reservation": {…CreateReservationRequest…}, "paymentMethod": "CASH" | "CARD"}` (needs `RESERVATION_CREATE` and `PAYMENT_RECORD`) creates the booking confirmed, records the payment and issues the receipt in one transaction, so the ticket PDF can be printed straight away. Each passenger may carry `passportNumber`, `phone`, their own `boardingStopId` / `dropOffStopId` and `extraLuggageKg`: their fare is the fare between their stops and extra luggage costs the line's cargo rate per kilo (below). The ticket prints the passport, phone and the passenger's own stops; the invoice lists each fare and each extra-luggage line.

## Shipments (suitcases, parcels, cargo)

Priced by the kilo at the rate of the line (`app.pricing.cargo-rate-per-kg`: Italy `IT` €1.50, France `FR` €2.00; Switzerland counts as the France line). Keep the rates in step with `beko-travel-web/src/lib/cargo.ts` (a test checks it).

| Endpoint | Access |
|---|---|
| `POST /public/shipments` | PUBLIC (rate limited): the website calculator's request, status `REQUESTED` |
| `GET /shipments?status=&q=`, `GET /shipments/{id}`, `POST /shipments`, `PUT /shipments/{id}` | ADMIN · STORE_MANAGER (`SHIPMENT_MANAGE`) |
| `POST /shipments/{id}/status` | `REQUESTED → ACCEPTED → IN_TRANSIT → DELIVERED`, or `CANCELLED` before departure (not once paid) |
| `POST /shipments/{id}/payment {method}` | also `PAYMENT_RECORD`: fiscal receipt from the same numbering as tickets; accepts a website request |
| `GET /shipments/{id}/note.pdf` | the shipment note, with the fiscal invoice once paid |

Weight, price and details can be corrected until the shipment is paid or leaves. Numbers look like `SHP-20261210-000001`.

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

Flyway migrations live in `src/main/resources/db/migration` (`V1`–`V19`). Never edit an applied migration; add a new one.

`V14` is reference data: the Durrës ↔ Ventimiglia line (`DUR-VTM` and `VTM-DUR`) from the operator's driving and rest timetable. Both directions leave at 18:00 and arrive at 04:35 two days later; each stop has its arrival and departure offset. Border crossings and driver changes are not stops. `V15` adds the Tiranë ↔ Roanne line (`TIR-ROA`, `ROA-TIR`) with the stops of the operator's flyer (Tiranë, Fush-Krujë, Laç, Lezhë, Shkodër; Annemasse, Genève, Bourg-en-Bresse, Lyon, Saint-Étienne, Roanne). **Its times are estimates** until the drivers' timetable exists; correct them with a new migration. The website's stop catalog (`beko-travel-web/src/lib/booking-data.ts`) is checked against both scripts by a test. `V16` adds website visitor statistics and `V17` payments with fiscal receipts. `V18` sets the fares by stop (below). `V19` adds per-passenger details (passport, own stops, fare, extra luggage) and shipments. Operational entities are soft-deactivated through their status.

### Fares

A ticket between Albania and a stop abroad costs that stop's fare (`route_stops.fare`), the same in both directions:

| Line | Stops | Fare |
|---|---|---|
| Italy (`DUR-VTM`, `VTM-DUR`) | Trieste … Brescia (Brescia included) | €60 |
| Italy | Dalmine … Ventimiglia | €70 |
| France (`TIR-ROA`, `ROA-TIR`) | Annemasse, Genève, Bourg-en-Bresse, Lyon, Saint-Étienne, Roanne | €120 |

Albanian stops have no fare. Between two stops abroad the higher fare applies. A booking without stops pays the journey's price, which is the full-line fare (€70 Italy, €120 France). `FareCalculator` applies the rule to search results (`price` is the fare between the searched cities) and to website holds; staff change fares per stop in the staff panel (Management → Routes → Stops). Reservations, seat assignments, tickets and audit logs are never deleted.

Two tables go beyond the spec's list, each for a specific reason:

- `refresh_tokens` makes logout and token rotation revocable on the server.
- `users.failed_login_attempts` / `locked_until` support brute-force protection.

## Extension points (not in the MVP)

- **OAuth providers:** add another authentication path that issues the same tokens.
- **Automatic WhatsApp/SMS messages:** implement `ReservationNotifier` (see website bookings).
- **DRIVER role:** add the row in `roles` plus its permission mappings.
