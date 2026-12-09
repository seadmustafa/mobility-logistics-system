import type { CurrentUser } from "@admin/types/auth";
import type { Reservation, ReservationSummary } from "@admin/types/api";

export interface ReservationCardModel {
  id: string;
  number: string;
  status: ReservationSummary["status"];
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
    origin: r.boardingStop?.city ?? r.journey.origin,
    destination: r.dropOffStop?.city ?? r.journey.destination,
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
  const active = reservation.status === "CONFIRMED" || reservation.status === "PENDING";
  const upcoming = new Date(reservation.journey.departureTime) > now;
  const journeyOpen =
    reservation.journey.status === "SCHEDULED" || reservation.journey.status === "BOARDING";
  const allowed =
    user.permissions.includes("RESERVATION_CANCEL") ||
    (reservation.userId === user.id && user.permissions.includes("RESERVATION_CANCEL_SELF"));
  return active && upcoming && journeyOpen && allowed;
}

/** Confirm / extend a website hold: staff with RESERVATION_CONFIRM, only while the hold is PENDING. */
export function canManageHold(
  reservation: Pick<Reservation, "status">,
  user: CurrentUser | null,
): boolean {
  return (
    !!user && reservation.status === "PENDING" && user.permissions.includes("RESERVATION_CONFIRM")
  );
}

/** "+355 69 123 4567" → https://wa.me/355691234567 (WhatsApp chat with the customer). */
export function whatsappChatUrl(phone: string | null | undefined): string | null {
  const digits = phone?.replace(/\D/g, "") ?? "";
  return digits.length >= 8 ? `https://wa.me/${digits}` : null;
}

/** Trip as the passenger travels it: their own stops for website bookings, else the route's ends. */
export function tripEnds(r: Pick<Reservation, "journey" | "boardingStop" | "dropOffStop">): {
  origin: string;
  destination: string;
} {
  return {
    origin: r.boardingStop?.city ?? r.journey.origin,
    destination: r.dropOffStop?.city ?? r.journey.destination,
  };
}

/** "1 h 05 min" / "25 min" until the hold ends (0 when already passed). */
export function holdTimeLeft(expiresAt: string, now = new Date()): string {
  const minutes = Math.max(0, Math.round((new Date(expiresAt).getTime() - now.getTime()) / 60000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`;
}
