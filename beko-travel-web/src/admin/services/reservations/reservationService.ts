import { api } from "@admin/services/api/client";
import type {
  CreateReservationRequest,
  Page,
  Reservation,
  ReservationListParams,
  ReservationSummary,
  Ticket,
} from "@admin/types/api";

export const reservationService = {
  list: (params: ReservationListParams) =>
    api.get<Page<ReservationSummary>>("/reservations", { ...params }),
  get: (id: string) => api.get<Reservation>(`/reservations/${id}`),
  create: (body: CreateReservationRequest) => api.post<Reservation>("/reservations", body),
  cancel: (id: string) => api.post<Reservation>(`/reservations/${id}/cancel`),
  /** Website hold → CONFIRMED (the ticket is issued by the backend). */
  confirm: (id: string) => api.post<Reservation>(`/reservations/${id}/confirm`),
  /** New hold end = now + minutes (backend default: the configured hold, capped at the booking cut-off). */
  extendHold: (id: string, minutes?: number) =>
    api.post<Reservation>(`/reservations/${id}/extend-hold`, minutes ? { minutes } : undefined),
  ticket: (id: string) => api.get<Ticket>(`/reservations/${id}/ticket`),
};
