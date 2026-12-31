<div align="center">

# Beko Travel — Mobility & Logistics System

**Booking and operations platform for an international coach line between Albania, Italy and France.**

Visitors book seats on the website without an account or online payment. The seats are held, the customer confirms on WhatsApp, and office staff confirm the booking in the staff panel at `/admin`.

[![Java](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)](https://openjdk.org/projects/jdk/21/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Spring Security](https://img.shields.io/badge/Spring%20Security-JWT-6DB33F?logo=springsecurity&logoColor=white)](https://spring.io/projects/spring-security)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Flyway](https://img.shields.io/badge/Flyway-migrations-CC0200?logo=flyway&logoColor=white)](https://flywaydb.org/)
[![Maven](https://img.shields.io/badge/Maven-3.9-C71A36?logo=apachemaven&logoColor=white)](https://maven.apache.org/)
<br/>
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TanStack Start](https://img.shields.io/badge/TanStack-Start%20%7C%20Query%20%7C%20Router-FF4154?logo=reactquery&logoColor=white)](https://tanstack.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)
<br/>
[![Tests](https://img.shields.io/badge/backend%20tests-107%20passing-brightgreen?logo=junit5&logoColor=white)](#testing-and-quality)
[![Testcontainers](https://img.shields.io/badge/Testcontainers-PostgreSQL-2496ED?logo=docker&logoColor=white)](https://testcontainers.com/)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1-6BA539?logo=openapiinitiative&logoColor=white)](#api-overview)
[![i18n](https://img.shields.io/badge/i18n-sq%20%7C%20it%20%7C%20en%20%7C%20de%20%7C%20fr-8A2BE2)](#internationalization)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

<img src="docs/screenshots/website-home.webp" alt="Beko Travel home page: Italian, Albanian and French Riviera photos behind the trip search" width="820"/>

</div>

---

## Table of contents

1. [Context](#context)
2. [Repository layout](#repository-layout)
3. [Architecture](#architecture)
   - [System context](#system-context)
   - [Containers and deployment](#containers-and-deployment)
   - [Booking flow](#booking-flow)
   - [Reservation lifecycle](#reservation-lifecycle)
   - [Backend modules](#backend-modules)
   - [Data model](#data-model)
4. [Key design decisions](#key-design-decisions)
5. [Tech stack](#tech-stack)
6. [Getting started](#getting-started)
7. [Configuration](#configuration)
8. [API overview](#api-overview)
9. [Security and privacy](#security-and-privacy)
10. [Internationalization](#internationalization)
11. [Testing and quality](#testing-and-quality)
12. [Screenshots](#screenshots)
13. [Roadmap](#roadmap)
14. [License](#license)

---

## Context

Beko Travel runs daily departures, with two Mercedes Sprinter minibuses of 17 seats each, from Albania (Durrës, Tiranë, Fush-Krujë, Laç, Lezhë, Shkodër) to northern Italy (Trieste … Milano, Torino, Genova … Ventimiglia) and to France and Switzerland (Annemasse, Genève, Bourg-en-Bresse, Lyon, Saint-Étienne, Roanne), and back. Most customers book by phone or WhatsApp and pay on board or at the office.

This system digitizes that way of working rather than replacing it:

| Goal | How |
|---|---|
| Customers can book online in a minute, in their language | Public website in sq / it / en / de; no account, no card |
| No double booking, ever | Seat holds share the staff reservations' row lock and unique index |
| Customers keep using WhatsApp | After booking, a click-to-chat message is pre-filled for the customer |
| Seats are never blocked forever | Holds expire after 2 hours (configurable) and the seats are released |
| Travellers know what awaits them | Travel guides at `/blog`: «A day in …» for every stop abroad, in the website's four languages |
| Staff run day-to-day operations | Staff panel (`/admin`): journeys, seat maps drawn as the vehicle, reservations, check-in, reports, users |

**Out of scope (on purpose):** online payment, customer accounts on the public website, and automatic WhatsApp messages. The last one can be added behind an existing port (see [Key design decisions](#key-design-decisions)).

## Repository layout

| Folder | What it is | Stack |
|---|---|---|
| [`bus-reservation-backend`](bus-reservation-backend) | REST API, modular monolith | Java 21, Spring Boot 3.5, Spring Security (JWT), JPA/Hibernate, PostgreSQL 16, Flyway |
| [`beko-travel-web`](beko-travel-web) | **The single frontend**: public website and booking flow at `/`, staff panel at `/admin` | TanStack Start (SSR), React 19, Tailwind 4, shadcn/ui, Nitro (Node server); staff panel: React Router, TanStack Query, Zustand, i18next |
| [`bus-reservation-frontend`](bus-reservation-frontend) | Old standalone admin app, **replaced** by `beko-travel-web/admin` and kept only for reference | React 19, Vite |

Each folder has its own README with the details.

---

## Architecture

### System context

```mermaid
flowchart LR
    visitor(["Visitor / customer"])
    staff(["Office staff<br/>admin · store manager"])
    wa["WhatsApp<br/>(customer's own app)"]

    subgraph beko["Beko Travel platform"]
        web["Public website<br/>beko-travel-web /"]
        admin["Staff panel<br/>beko-travel-web /admin"]
        api["REST API<br/>bus-reservation-backend"]
        db[("PostgreSQL 16")]
    end

    visitor -- "search, book, check status" --> web
    web -- "/api/v1 (JSON)" --> api
    visitor -- "sends pre-filled confirmation" --> wa
    wa -- "message to office number" --> staff
    staff -- "confirm hold, check-in, manage" --> admin
    admin -- "/api/v1 + JWT" --> api
    api --> db
```

### Containers and deployment

One domain, one reverse proxy. The website is server-side rendered by a small Node server; the API is a Spring Boot jar. `/api` goes **directly** to Spring Boot, so the backend sees the real client IP its rate limits rely on.

```mermaid
flowchart TB
    browser["Browser"]

    subgraph host["Server / VM"]
        proxy["Reverse proxy (nginx, TLS)"]
        node["beko-travel-web<br/>Node server (Nitro, SSR)<br/>site /, blog /blog, staff panel /admin<br/>127.0.0.1:13000 (systemd: beko-web)"]
        spring["bus-reservation-backend<br/>Spring Boot<br/>127.0.0.1:18080 (systemd: beko-backend)"]
        job["HoldExpiryJob<br/>(scheduled, every minute)"]
        pg[("PostgreSQL 16<br/>:5432")]
    end

    browser -- "https://bekotravel.al/" --> proxy
    proxy -- "/" --> node
    proxy -- "/api/*" --> spring
    spring --- job
    spring -- "JDBC / HikariCP" --> pg
```

In production both apps listen on 127.0.0.1 only (ports set in `deploy/`, chosen so they do not collide with other projects on the server) and only nginx is public. In local development the website's dev server forwards `/api` to `localhost:8080`, and `docker compose` provides PostgreSQL (and optionally pgAdmin).

### Booking flow

```mermaid
sequenceDiagram
    autonumber
    actor V as Visitor
    participant W as Website
    participant A as API
    participant DB as PostgreSQL
    actor S as Office staff

    V->>W: Choose destination, date, Albanian stop
    W->>A: GET /journeys?origin=…&destination=…
    A-->>W: Departures, price, free seats
    V->>W: Passengers + WhatsApp number
    W->>A: POST /public/reservations
    A->>DB: SELECT … FOR UPDATE (journey row lock)
    A->>DB: Pick free seats, insert PENDING hold (expires_at = now + 2h)
    A-->>W: Reference, seats, expiresAt
    W-->>V: "Your seats are held" + Confirm on WhatsApp
    V->>S: WhatsApp message (pre-filled, from customer's phone)
    S->>A: POST /reservations/{id}/confirm (JWT)
    A->>DB: PENDING → CONFIRMED, issue ticket + signed QR
    Note over A,DB: If nobody confirms: HoldExpiryJob → EXPIRED, seats released
    V->>W: Check status (reference + phone)
    W->>A: POST /public/reservations/lookup
    A-->>W: CONFIRMED, ticket number
```

### Reservation lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: website booking<br/>(seats held)
    [*] --> CONFIRMED: staff or customer-account booking
    PENDING --> CONFIRMED: staff confirm<br/>(ticket issued)
    PENDING --> PENDING: staff extend hold
    PENDING --> EXPIRED: hold time passed<br/>(seats released)
    PENDING --> CANCELLED: staff release
    CONFIRMED --> CANCELLED: cancel<br/>(seats released, ticket cancelled)
    CONFIRMED --> COMPLETED: journey done
    CONFIRMED --> NO_SHOW: not boarded
    EXPIRED --> [*]
    CANCELLED --> [*]
    COMPLETED --> [*]
    NO_SHOW --> [*]
```

`PENDING` and `CONFIRMED` hold seats; every other state has released them. A hold never outlives the booking cut-off (30 minutes before departure).

### Backend modules

The backend is a **modular monolith**: one deployable, packages by business capability, and dependencies pointing inward to `common`.

```mermaid
flowchart LR
    subgraph web_layer["HTTP"]
        ctrl["Controllers<br/>DTO validation, one service call"]
    end
    subgraph domain["Business capabilities"]
        auth["auth<br/>login, JWT, refresh rotation"]
        user["user · role · permission<br/>RBAC"]
        store["store<br/>store-scoped access"]
        bus["bus<br/>seat layouts"]
        route["route<br/>ordered stops"]
        journey["journey<br/>schedule, search, availability"]
        res["reservation<br/>staff bookings, public holds,<br/>expiry, notifications port"]
        ticket["ticket<br/>signed QR payloads"]
        checkin["checkin"]
        report["report<br/>aggregate SQL"]
        audit["audit<br/>audit trail"]
    end
    common["common<br/>errors · i18n · paging · config · rate limiting"]

    ctrl --> domain
    res --> journey & bus & ticket & audit & store
    checkin --> ticket & res
    journey --> route & bus & store
    domain --> common
```

Controllers validate and delegate. Business rules live in dedicated policies (`ReservationPolicy`, `HoldPolicy`, `CancellationPolicy`, `CheckInPolicy`, `ReservationAccessPolicy`), and JPA entities never leave the service layer.

### Data model

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : ""
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : ""
    STORES ||--o{ STORE_USERS : "staffed by"
    USERS ||--o{ STORE_USERS : ""
    STORES ||--o{ BUSES : owns
    BUSES ||--o{ BUS_SEATS : "seat layout"
    ROUTES ||--o{ ROUTE_STOPS : "ordered stops"
    ROUTES ||--o{ JOURNEYS : scheduled
    BUSES ||--o{ JOURNEYS : operates
    STORES ||--o{ JOURNEYS : manages
    JOURNEYS ||--o{ RESERVATIONS : ""
    USERS |o--o{ RESERVATIONS : "owner (optional)"
    ROUTE_STOPS |o--o{ RESERVATIONS : "boarding / drop-off"
    RESERVATIONS ||--o{ RESERVATION_PASSENGERS : ""
    RESERVATIONS ||--o{ RESERVATION_SEATS : ""
    BUS_SEATS ||--o{ RESERVATION_SEATS : ""
    RESERVATIONS ||--o| TICKETS : "issued on confirm"
    TICKETS ||--o{ CHECK_INS : ""
    USERS ||--o{ REFRESH_TOKENS : ""

    RESERVATIONS {
        uuid id PK
        string reservation_number UK
        string status "PENDING CONFIRMED CANCELLED EXPIRED COMPLETED NO_SHOW"
        string source "WEB CUSTOMER STAFF"
        timestamptz expires_at "end of hold"
        string contact_name
        string contact_phone "normalized +E164"
        numeric total_amount
    }
    RESERVATION_SEATS {
        uuid journey_id
        uuid seat_id
        timestamptz released_at "NULL = seat taken"
    }
```

The schema is owned by Flyway (`V1`–`V18`; `V14`/`V15` add the Italy and France lines, `V16` website visitor statistics, `V17` payments with fiscal receipts, `V18` fares by stop); Hibernate only validates it. `audit_logs` (not drawn) records every state change with actor, IP and before/after values.

---

## Key design decisions

| # | Decision | Why |
|---|---|---|
| 1 | **Double booking is prevented by the database**: journey row lock (`SELECT … FOR UPDATE`), availability check under the lock, and a partial unique index `(journey_id, seat_id) WHERE released_at IS NULL` | Correct under any concurrency; a violation is translated to `409 SEAT_ALREADY_RESERVED`, never a 500. Proven by an 8-thread HTTP test. |
| 2 | **Website bookings are PENDING holds with `expires_at`**, released by a scheduled job | No payment means no other proof of intent; the hold bounds how long a seat can be blocked. |
| 3 | **WhatsApp click-to-chat** instead of the WhatsApp Business API | Free and immediate, needs no Meta approval, and the customer's message proves they own the number. A `ReservationNotifier` port lets the Business API (or SMS) be added later without touching the booking flow. |
| 4 | **Seats are assigned by the server** for website bookings (front to back) | Simpler for a coach line, keeps groups together, and leaves less to abuse than a public seat map. |
| 5 | **Abuse guards without accounts**: international phone required, max active holds per phone, per-IP rate limits, staff release | An anonymous form that blocks seats is the main product risk. |
| 6 | **Lookup by reference + phone via POST** | Keeps phone numbers out of URLs and access logs; a wrong phone answers exactly like an unknown reference. |
| 7 | **Modular monolith, one PostgreSQL** | The right size for the business: transactional consistency and simple operations, with clear module seams if anything ever has to split. |
| 8 | **Tests against real PostgreSQL** (Testcontainers or an external DB), not H2 | Partial indexes, row locks and `timestamptz` behave differently on H2. |

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Java 21, Spring Boot 3.5 (Web, Security, Data JPA, Validation, Actuator), Hibernate 6, Flyway 11, JJWT, springdoc-openapi, Lombok |
| Database | PostgreSQL 16 (partial unique indexes, row locks, `timestamptz`, JSONB audit values) |
| Website | TanStack Start (SSR) + Router + Query, React 19, TypeScript, Tailwind CSS 4, shadcn/ui (Radix), framer-motion, Nitro (Node server build) |
| Staff panel (`/admin`) | Same app, separate lazy bundle: React Router 7, TanStack Query, Zustand, React Hook Form + Zod, i18next; CSS scoped with PostCSS |
| Testing | JUnit 5, AssertJ, Spring Boot Test, Testcontainers (backend); Vitest, Testing Library, MSW (staff panel); Playwright (end-to-end checks) |
| Tooling | Maven, npm, ESLint, Prettier, Docker / docker compose, pgAdmin |

---

## Getting started

### Prerequisites

- JDK 21 and Maven 3.9+ (or IntelliJ IDEA)
- Node.js 20+
- PostgreSQL 16 (local install, or Docker)

### 1. Backend (port 8080)

```bash
cd bus-reservation-backend
cp .env.example .env            # then set JWT_SECRET and TICKET_SIGNING_SECRET (openssl rand -base64 48)
docker compose up -d postgres   # or use a local PostgreSQL with the credentials from .env
mvn spring-boot:run             # dev profile: loads .env, migrates, seeds demo data
```

Check http://localhost:8080/actuator/health (`{"status":"UP"}`) and the API docs at http://localhost:8080/swagger-ui.html.

Dev logins: `admin`, `manager`, `user`, all with the password `development-password`. The seed data creates the two shuttles (Sprinter Transfer 45 layout, 17 seats) and schedules daily departures on both lines (`DUR-VTM`/`VTM-DUR`, `TIR-ROA`/`ROA-TIR`, from Flyway) for six weeks, one confirmed booking and one website hold.

### 2. Website and staff panel (port 3000)

```bash
cd beko-travel-web
npm install
npm run dev                     # site: http://localhost:3000, staff: http://localhost:3000/admin
```

The dev server forwards `/api` to the backend on port 8080, so the browser only ever talks to port 3000.

### Ports

| Service | URL |
|---|---|
| Website | http://localhost:3000 |
| Staff panel | http://localhost:3000/admin |
| API | http://localhost:8080/api/v1 |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| Health | http://localhost:8080/actuator/health |
| PostgreSQL | localhost:5432 |
| pgAdmin (optional) | http://localhost:5050 (`docker compose --profile tools up -d pgadmin`) |

### Production

One Ubuntu/Debian server, no Docker: nginx with HTTPS in front of the backend and the website as systemd services, PostgreSQL, daily backups. See [deploy/README.md](deploy/README.md) (`check-server.sh`, `install.sh`, `update.sh`).

## Configuration

Backend settings come from environment variables (or `.env` in the dev profile). The most important ones:

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` / `DATABASE_USERNAME` / `DATABASE_PASSWORD` | `jdbc:postgresql://localhost:5432/busreservation` | Database connection |
| `JWT_SECRET`, `TICKET_SIGNING_SECRET` | none, required | HS256 key and QR signing key, each ≥ 32 random bytes, different |
| `SPRING_PROFILES_ACTIVE` | `dev` | `dev` / `test` / `prod` |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Allowed browser origins (`*` is refused) |
| `BOOKING_HOLD_DURATION` | `PT2H` | How long a website booking holds its seats |
| `BOOKING_MAX_ACTIVE_HOLDS_PER_PHONE` | `2` | Unconfirmed holds per phone number |
| `PUBLIC_RESERVATIONS_PER_IP_PER_HOUR` / `PUBLIC_LOOKUPS_PER_IP_PER_HOUR` | `10` / `60` | Public endpoint rate limits |
| `BUSINESS_TIMEZONE` | `Europe/Tirane` | Date filters and reservation numbers |

Website: `VITE_API_BASE_URL` (default `/api/v1`) and `BACKEND_URL` for the dev server (default `http://127.0.0.1:8080`). See each project's README for the full lists.

## API overview

All endpoints live under `/api/v1` and return one envelope:

```json
{ "success": true, "data": { }, "error": null, "timestamp": "2026-12-07T10:00:00Z" }
{ "success": false, "data": null, "error": { "code": "NOT_ENOUGH_SEATS", "message": "…", "details": [] } }
```

| Area | Endpoints | Access |
|---|---|---|
| Public search | `GET /journeys`, `GET /journeys/{id}`, `GET /journeys/{id}/seats` | Public |
| Website booking | `POST /public/reservations`, `POST /public/reservations/lookup` | Public, rate limited |
| Auth | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me` | Public / authenticated |
| Reservations | `GET/POST /reservations`, `POST /reservations/{id}/cancel` | Owner, store manager (own stores), admin |
| Hold handling | `POST /reservations/{id}/confirm`, `POST /reservations/{id}/extend-hold` | Store manager (own stores), admin |
| Tickets and check-in | `GET /reservations/{id}/ticket`, `POST /checkins` | Owner / staff |
| Operations | `/stores`, `/buses`, `/routes`, `/journeys` (write), `/reports/*`, `/admin/users`, `/admin/audit-logs` | Staff, scoped by role |

Error codes are stable (`SEAT_ALREADY_RESERVED`, `NOT_ENOUGH_SEATS`, `TOO_MANY_ACTIVE_HOLDS`, `RESERVATION_HOLD_EXPIRED`, `TOO_MANY_REQUESTS`, …). The full contract is in Swagger UI, and the matrix of who can call what is in the [backend README](bus-reservation-backend/README.md#endpoint-security-matrix).

## Security and privacy

- **Authentication:** short-lived JWT access tokens (15 min) and opaque refresh tokens stored as SHA-256 hashes. Refresh tokens rotate on every use, and reusing an old one revokes all of that user's sessions. Passwords are hashed with BCrypt (strength 12), and repeated wrong passwords lock the account temporarily.
- **Authorization:** RBAC (`ADMIN`, `STORE_MANAGER`, `USER`). Permissions are checked with `@PreAuthorize`, and store managers only reach their own stores' data.
- **Secrets:** come only from the environment. `.env` is ignored by git. The prod profile refuses to start without its secrets and never seeds data.
- **Public endpoints:** per-IP sliding-window rate limits, a per-phone hold limit, server-side validation, and lookups that don't reveal whether a reservation exists.
- **Personal data:** phone numbers are normalized and never placed in URLs. Logs mask phone numbers. Audit entries never contain passwords or tokens.
- **Tickets:** QR payloads are HMAC-signed with `TICKET_SIGNING_SECRET`.

## Internationalization

| Surface | Languages |
|---|---|
| Website | Albanian (default), Italian, English, German |
| Staff panel | English, Albanian, Italian, French |
| API error messages | Albanian, English, Italian, French, chosen by `Accept-Language` (German falls back to English) |

## Testing and quality

```bash
cd bus-reservation-backend && mvn verify                 # 107 tests: unit + integration on real PostgreSQL
cd beko-travel-web && npm run test && npm run typecheck && npm run lint && npm run build
                                                         # 98 tests (staff panel, booking catalog, city guides, shipping calculator): Vitest, Testing Library, MSW
```

Highlights:

- **Double booking:** `DoubleBookingConcurrencyIntegrationTest` sends 8 parallel requests for the same seat. Exactly one gets 201; the others get 409.
- **Website bookings:** `PublicBookingIntegrationTest` covers the whole hold lifecycle: holding and auto-assigning seats, lookup by phone, the per-phone limit, stop validation, staff confirmation with a ticket, store-scoped access, expiry releasing seats, extension, and holds staying out of revenue.
- **Staff panel:** the tests render the real route tree against an in-memory MSW backend. `holds.test.tsx` covers confirming, extending and releasing holds, backend refusals, access by role, and the dashboard filter.
- **Integration tests over real HTTP:** they go through security filters and serialization against PostgreSQL. They use Testcontainers, or `TEST_DATABASE_URL` when Docker isn't available.

## Screenshots

### Website

| Home: three rivieras behind the trip search | Choose a departure |
|---|---|
| ![Home page with the Italian, Albanian and French Riviera and the search](docs/screenshots/website-home.webp) | ![Departures with price and free seats](docs/screenshots/booking-1-departures.webp) |
| **Passengers & WhatsApp number** | **Review & total (pay on board)** |
| ![Passenger details with phone validation](docs/screenshots/booking-2-passengers.webp) | ![Review step with total](docs/screenshots/booking-3-review.webp) |
| **Seats held, confirm on WhatsApp** | **Booking status** |
| ![Booking confirmation with seats held and the Confirm on WhatsApp button](docs/screenshots/booking-4-held-whatsapp.webp) | ![Status page waiting for confirmation](docs/screenshots/booking-5-status.webp) |
| **Parcels: price calculator by the kilo** | **On a phone, in Albanian** |
| ![Shipping calculator with the estimated price](docs/screenshots/shipping-calculator.webp) | <img src="docs/screenshots/mobile-home-sq.webp" alt="Home page on a phone, in Albanian" width="260"/> |

### Staff panel (`/admin`)

| Dashboard: quick actions and what is waiting | Sell a ticket at the counter |
|---|---|
| ![Staff dashboard with quick actions, website holds and shipment requests](docs/screenshots/admin-dashboard.webp) | ![Counter sale with passport, phone, own stops and extra luggage per passenger](docs/screenshots/admin-sell-ticket.webp) |
| **Website holds waiting for confirmation** | **Confirm, extend or release a hold** |
| ![Reservations filtered to pending website holds](docs/screenshots/admin-reservations.webp) | ![Website booking panel with WhatsApp link and actions](docs/screenshots/admin-hold.webp) |
| **Shipments: accept, pay, print** | **Check-in: type or scan the QR code** |
| ![Shipments list with payment and status actions](docs/screenshots/admin-shipments.webp) | ![Check-in page with the camera QR scanner](docs/screenshots/admin-checkin.webp) |
| **Seat map: the Sprinter seen from above** | |
| <img src="docs/screenshots/admin-seat-map.webp" alt="Seat map drawn as the vehicle: driver front-left, door on the right, 17 seats and the luggage area" width="380"/> | |

### Ticket and API

| Printable ticket with the fiscal invoice | API documentation (Swagger UI) |
|---|---|
| <img src="docs/screenshots/ticket-pdf.webp" alt="Ticket PDF with logo, NIPT, boarding QR code and the invoice with 21% VAT" width="380"/> | ![Swagger UI](docs/screenshots/api-swagger.webp) |

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Backend seat holds: public booking, expiry job, confirm / extend, abuse guards | ✅ Done |
| 2 | Website on the real API: booking wizard, WhatsApp confirmation, status page | ✅ Done |
| 3 | Single frontend: staff panel moved into the website under `/admin`; confirm / extend / release holds, Albanian-time display, passengers' own stops, "waiting for confirmation" dashboard card; dev timetable tops itself up | ✅ Done |
| 4 | Counter sales (booking + payment in one step), per-passenger passport, stops, fare and extra luggage; shipments with website calculator; production ticket (logo, NIPT, 21% VAT, QR check-in link); riviera hero; simpler staff panel | ✅ Done |
| 5 | Production: real Italy timetable (Durrës ↔ Ventimiglia, times at every stop) ✅; fares per destination ✅; deployment without Docker on one server (systemd, nginx, HTTPS, backups, see [deploy/README.md](deploy/README.md)) ✅; Sprinter Transfer 45 seat layout, 17 seats, drawn as the vehicle ✅; city guides blog ✅; faster homepage photos ✅ | ✅ Done |
| 6 | Weekly timetable job (departures two weeks ahead, every Thursday) ✅; France line +4 h ✅; CI pipeline, design clean-up of the website | 🚧 In progress |

Known gaps:

- **Rate limiting:** it is in memory, so a multi-instance deployment needs it at the proxy or in a shared store.
- **Notifications:** the notifier only logs until a WhatsApp Business API or SMS channel is chosen.

## License

[MIT](LICENSE) © 2026 Sead
