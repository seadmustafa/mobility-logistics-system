import type {
  JourneySearchParams,
  ManagedJourneyParams,
  ReportFilter,
  ReservationListParams,
  ShipmentListParams,
} from "@admin/types/api";

/** Centralised TanStack Query keys so invalidation stays consistent. */
export const queryKeys = {
  journeys: {
    all: ["journeys"] as const,
    search: (p: JourneySearchParams) => ["journeys", "search", p] as const,
    managed: (p: ManagedJourneyParams) => ["journeys", "managed", p] as const,
    detail: (id: string) => ["journeys", "detail", id] as const,
    seats: (id: string) => ["journeys", "seats", id] as const,
  },
  reservations: {
    all: ["reservations"] as const,
    list: (p: ReservationListParams) => ["reservations", "list", p] as const,
    detail: (id: string) => ["reservations", "detail", id] as const,
    ticket: (id: string) => ["reservations", "ticket", id] as const,
  },
  shipments: {
    all: ["shipments"] as const,
    list: (p: ShipmentListParams) => ["shipments", "list", p] as const,
  },
  checkIn: (ticketNumber: string) => ["checkin", ticketNumber] as const,
  users: { all: ["users"] as const, list: (p: object) => ["users", "list", p] as const },
  stores: { all: ["stores"] as const, list: (p: object) => ["stores", "list", p] as const },
  buses: {
    all: ["buses"] as const,
    list: (p: object) => ["buses", "list", p] as const,
    seats: (id: string) => ["buses", "seats", id] as const,
  },
  routes: { all: ["routes"] as const, list: (p: object) => ["routes", "list", p] as const },
  reports: {
    all: ["reports"] as const,
    of: (kind: string, f: ReportFilter & object) => ["reports", kind, f] as const,
  },
  me: ["me"] as const,
};
