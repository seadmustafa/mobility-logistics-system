import type { CurrentUser } from '@/types/auth';
import type { Reservation, ReservationSummary } from '@/types/api';

export interface ReservationCardModel {
  id: string;
  number: string;
  status: ReservationSummary['status'];
  origin: string;
  destination: string;
  departureTime: string;
  totalAmount: number;
  currency: string;
}

export function toReservationCard(r: ReservationSummary): ReservationCardModel {
  return {
    id: r.id,
    number: r.reservationNumber,
    status: r.status,
    origin: r.journey.origin,
    destination: r.journey.destination,
    departureTime: r.journey.departureTime,
    totalAmount: r.totalAmount,
    currency: r.currency,
  };
}

/**
 * Whether to OFFER cancellation. This is only a UX hint (active reservation, journey not departed, caller has a
 * cancel permission); the backend's CancellationPolicy makes the decision and may still refuse
 * (e.g. CANCELLATION_DEADLINE_PASSED), which the UI then explains.
 */
export function canOfferCancellation(
  reservation: Reservation,
  user: CurrentUser | null,
  now = new Date(),
): boolean {
  if (!user) return false;
  const active = reservation.status === 'CONFIRMED' || reservation.status === 'PENDING';
  const upcoming = new Date(reservation.journey.departureTime) > now;
  const journeyOpen = reservation.journey.status === 'SCHEDULED' || reservation.journey.status === 'BOARDING';
  const allowed =
    user.permissions.includes('RESERVATION_CANCEL') ||
    (reservation.userId === user.id && user.permissions.includes('RESERVATION_CANCEL_SELF'));
  return active && upcoming && journeyOpen && allowed;
}
