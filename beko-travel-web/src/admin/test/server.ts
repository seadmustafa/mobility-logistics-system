import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { Role } from "@admin/types/auth";
import type { CreateReservationRequest } from "@admin/types/api";
import {
  API,
  JOURNEY_ID,
  USERS,
  db,
  journeyDetails,
  journeySummary,
  makeReservation,
  toSummary,
} from "./fixtures";

export const ok = <T>(data: T, status = 200) =>
  HttpResponse.json(
    { success: true, data, message: null, error: null, timestamp: new Date().toISOString() },
    { status },
  );

export const fail = (status: number, code: string, message = code, details: unknown[] = []) =>
  HttpResponse.json(
    {
      success: false,
      data: null,
      message: null,
      error: { code, message, details },
      timestamp: new Date().toISOString(),
    },
    { status },
  );

export const page = <T>(items: T[]) => ({
  items,
  page: 0,
  size: 20,
  totalElements: items.length,
  totalPages: items.length ? 1 : 0,
});

/** Tokens look like "access-<ROLE>" so handlers can tell who is calling. */
function roleOf(request: Request): Role | null {
  const header = request.headers.get("Authorization") ?? "";
  const match = /^Bearer access-(ADMIN|STORE_MANAGER|USER)$/.exec(header);
  return (match?.[1] as Role | undefined) ?? null;
}

function authed(request: Request) {
  const role = roleOf(request);
  return role ? USERS[role] : null;
}

const tokens = (role: string) => ({
  accessToken: `access-${role}`,
  refreshToken: `refresh-${role}`,
  tokenType: "Bearer",
  expiresIn: 900,
});

export const handlers = [
  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { username: string; password: string };
    const role = (Object.keys(USERS) as Role[]).find((r) => USERS[r].username === body.username);
    if (!role || body.password !== "secret-password")
      return fail(401, "INVALID_CREDENTIALS", "Invalid username or password.");
    return ok(tokens(role));
  }),
  http.post(`${API}/auth/refresh`, async ({ request }) => {
    const { refreshToken } = (await request.json()) as { refreshToken: string };
    const role = refreshToken.replace("refresh-", "");
    return role in USERS ? ok(tokens(role)) : fail(401, "INVALID_TOKEN");
  }),
  http.post(`${API}/auth/logout`, () => new HttpResponse(null, { status: 204 })),
  http.get(`${API}/auth/me`, ({ request }) => {
    const user = authed(request);
    return user ? ok(user) : fail(401, "AUTHENTICATION_REQUIRED");
  }),
  http.put(`${API}/users/me`, async ({ request }) => {
    const user = authed(request);
    if (!user) return fail(401, "AUTHENTICATION_REQUIRED");
    return ok({ ...user, ...((await request.json()) as object) });
  }),

  http.get(`${API}/journeys`, () =>
    ok(
      page([
        {
          ...journeySummary,
          availableSeats: db.seats.filter((s) => s.status === "AVAILABLE").length,
        },
      ]),
    ),
  ),
  http.get(`${API}/journeys/managed`, () => ok(page([]))),
  http.get(`${API}/journeys/:id`, ({ params }) =>
    params.id === JOURNEY_ID
      ? ok(journeyDetails)
      : fail(404, "JOURNEY_NOT_FOUND", "Journey not found."),
  ),
  http.get(`${API}/journeys/:id/seats`, () =>
    ok({
      journeyId: JOURNEY_ID,
      rows: 1,
      columns: 4,
      availableSeats: db.seats.filter((s) => s.status === "AVAILABLE").length,
      seats: db.seats,
    }),
  ),

  http.get(`${API}/reservations`, ({ request }) => {
    const user = authed(request);
    if (!user) return fail(401, "AUTHENTICATION_REQUIRED");
    const status = new URL(request.url).searchParams.get("status");
    return ok(page(db.reservations.filter((r) => !status || r.status === status).map(toSummary)));
  }),
  http.get(`${API}/reservations/:id`, ({ params }) => {
    const r = db.reservations.find((x) => x.id === params.id);
    return r ? ok(r) : fail(404, "RESERVATION_NOT_FOUND");
  }),
  http.post(`${API}/reservations`, async ({ request }) => {
    const user = authed(request);
    if (!user) return fail(401, "AUTHENTICATION_REQUIRED");
    const body = (await request.json()) as CreateReservationRequest;
    const taken = db.seats.filter(
      (s) => body.seatIds.includes(s.seatId) && s.status !== "AVAILABLE",
    );
    if (taken.length > 0) {
      return fail(
        409,
        "SEAT_ALREADY_RESERVED",
        "The selected seat is no longer available.",
        taken.map((s) => ({
          field: "seatIds",
          code: "SEAT_ALREADY_RESERVED",
          message: s.seatNumber,
        })),
      );
    }
    db.seats = db.seats.map((s) =>
      body.seatIds.includes(s.seatId) ? { ...s, status: "RESERVED" } : s,
    );
    const reservation = makeReservation({
      id: `res-${db.reservations.length + 1}`,
      userId: user.id,
      totalAmount: 45 * body.seatIds.length,
      passengers: body.passengers.map((p, i) => {
        const seat = db.seats.find((s) => s.seatId === body.seatIds[i]);
        return {
          id: `p${i}`,
          firstName: p.firstName,
          lastName: p.lastName,
          email: p.email ?? null,
          phone: p.phone ?? null,
          dateOfBirth: null,
          seatId: seat?.seatId ?? "",
          seatNumber: seat?.seatNumber ?? "",
        };
      }),
    });
    db.reservations.push(reservation);
    return ok(reservation, 201);
  }),
  http.post(`${API}/reservations/:id/cancel`, ({ params }) => {
    const r = db.reservations.find((x) => x.id === params.id);
    if (!r) return fail(404, "RESERVATION_NOT_FOUND");
    r.status = "CANCELLED";
    r.cancelledAt = new Date().toISOString();
    return ok(r);
  }),
  http.post(`${API}/reservations/:id/confirm`, ({ params, request }) => {
    if (!authed(request)) return fail(401, "AUTHENTICATION_REQUIRED");
    const r = db.reservations.find((x) => x.id === params.id);
    if (!r) return fail(404, "RESERVATION_NOT_FOUND");
    if (r.status !== "PENDING") return fail(422, "RESERVATION_NOT_PENDING");
    r.status = "CONFIRMED";
    r.confirmedAt = new Date().toISOString();
    r.expiresAt = null;
    r.ticketNumber = "TKT-20261001-000200";
    return ok(r);
  }),
  http.post(`${API}/reservations/:id/extend-hold`, ({ params, request }) => {
    if (!authed(request)) return fail(401, "AUTHENTICATION_REQUIRED");
    const r = db.reservations.find((x) => x.id === params.id);
    if (!r) return fail(404, "RESERVATION_NOT_FOUND");
    if (r.status !== "PENDING") return fail(422, "RESERVATION_NOT_PENDING");
    r.expiresAt = new Date(Date.now() + 120 * 60_000).toISOString();
    return ok(r);
  }),
  http.get(`${API}/reservations/:id/ticket`, ({ params }) => {
    const r = db.reservations.find((x) => x.id === params.id);
    if (!r) return fail(404, "RESERVATION_NOT_FOUND");
    return ok({
      ticketNumber: r.ticketNumber,
      reservationNumber: r.reservationNumber,
      status: r.status === "CANCELLED" ? "CANCELLED" : "ACTIVE",
      reservationStatus: r.status,
      issuedAt: r.createdAt,
      qrPayload: `${r.ticketNumber}.signature`,
      journey: r.journey,
      passengers: r.passengers,
    });
  }),

  // Admin / manager data used by dashboards and management.
  http.get(`${API}/admin/users`, () =>
    ok(
      page(
        Object.values(USERS).map((u) => ({
          ...u,
          status: "ACTIVE",
          lastLoginAt: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })),
      ),
    ),
  ),
  http.get(`${API}/stores`, () => ok(page([]))),
  http.get(`${API}/buses`, () => ok(page([]))),
  http.get(`${API}/routes`, () => ok(page([]))),
  http.get(`${API}/reports/reservations`, () =>
    ok({ from: null, to: null, totalReservations: 0, totalSeats: 0, byStatus: [], revenue: [] }),
  ),
  http.get(`${API}/reports/seat-utilization`, () => ok([])),
  http.get(`${API}/reports/store`, () => ok([])),
];

export const server = setupServer(...handlers);
