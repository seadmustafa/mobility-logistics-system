import { api } from '@/services/api/client';
import type {
  CreateReservationRequest,
  Page,
  Reservation,
  ReservationListParams,
  ReservationSummary,
  Ticket,
} from '@/types/api';

export const reservationService = {
  list: (params: ReservationListParams) => api.get<Page<ReservationSummary>>('/reservations', { ...params }),
  get: (id: string) => api.get<Reservation>(`/reservations/${id}`),
  create: (body: CreateReservationRequest) => api.post<Reservation>('/reservations', body),
  cancel: (id: string) => api.post<Reservation>(`/reservations/${id}/cancel`),
  ticket: (id: string) => api.get<Ticket>(`/reservations/${id}/ticket`),
};
