import type { Role } from "@admin/types/auth";

export const PATHS = {
  login: "/login",
  dashboard: "/dashboard",
  journeys: "/journeys",
  journey: (id: string) => `/journeys/${id}`,
  reservations: "/reservations",
  reservation: (id: string) => `/reservations/${id}`,
  checkIn: "/check-in",
  shipments: "/shipments",
  management: "/management",
  reports: "/reports",
  settings: "/settings",
  forbidden: "/403",
  notFound: "/404",
} as const;

/** UX-level route access. The backend enforces the real authorization on every call. */
export const ROUTE_ROLES = {
  checkIn: ["STORE_MANAGER", "ADMIN"],
  shipments: ["STORE_MANAGER", "ADMIN"],
  management: ["ADMIN"],
  reports: ["STORE_MANAGER", "ADMIN"],
} as const satisfies Record<string, readonly Role[]>;
