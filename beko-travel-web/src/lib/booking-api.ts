import { apiBlob, apiRequest, ApiError } from "@/lib/api/http";
import {
  cityKey,
  getRouteById,
  getStopsForRoute,
  routeTerminals,
  ROUTES,
} from "@/lib/booking-data";
import type { Booking, BookingInput, Route, Stop, Trip } from "@/lib/booking-types";

// Booking API used by the website. The network catalog (routes, stops) is static site data; departures,
// availability and bookings come from the Spring Boot backend.

interface JourneySummary {
  id: string;
  routeCode: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  currency: string;
  availableSeats: number;
  /** At the searched origin / destination city (null when not searched for). */
  boardingTime: string | null;
  dropOffTime: string | null;
}

interface Page<T> {
  items: T[];
  totalElements: number;
}

interface JourneyDetails {
  id: string;
  route: { stops: { id: string; stopName: string; city: string; sequenceNumber: number }[] };
}

const SERVICE_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Tirane",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toTrip(routeId: string, j: JourneySummary): Trip {
  // A line runs for 34 hours, so the traveller's day is the day the coach reaches their stop.
  const boardingTime = j.boardingTime ?? j.departureTime;
  return {
    id: j.id,
    routeId,
    serviceDate: SERVICE_DATE.format(new Date(boardingTime)),
    departureTime: j.departureTime,
    arrivalTime: j.arrivalTime,
    boardingTime,
    dropOffTime: j.dropOffTime,
    capacityRemaining: j.availableSeats,
    price: Number(j.price),
    currency: j.currency,
  };
}

/** "Arta Hoxha" -> first "Arta", last "Hoxha"; "Ana Maria Gjoka" -> "Ana Maria" / "Gjoka". */
export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  const lastName = parts.length > 1 ? parts.pop()! : "";
  return { firstName: parts.join(" "), lastName };
}

/** Same rule as the backend: international number with country code, e.g. +355 69 123 4567. */
export function isInternationalPhone(raw: string): boolean {
  const compact = raw.trim().replace(/[\s().\-/]/g, "");
  return /^(\+|00)[1-9]\d{7,14}$/.test(compact);
}

export const bookingApi = {
  async getRoutes(): Promise<Route[]> {
    return ROUTES;
  },

  async getStops(routeId: string): Promise<Stop[]> {
    return getStopsForRoute(routeId);
  },

  /**
   * Upcoming departures of a line direction. With `between`, only departures that serve those stops in
   * that order: any route calling at both cities matches, not only routes that end there. Without it,
   * every departure of the line (searched between the line's first and last stop).
   */
  async getTrips(
    routeId: string,
    between?: { fromCity?: string; toCity?: string },
    signal?: AbortSignal,
  ): Promise<Trip[]> {
    const terminals = routeTerminals(routeId);
    if (!getRouteById(routeId) || !terminals) return [];
    const params = new URLSearchParams({ size: "100", sort: "departureTime,asc" });
    if (between?.fromCity || between?.toCity) {
      if (between.fromCity) params.set("origin", between.fromCity);
      if (between.toCity) params.set("destination", between.toCity);
    } else {
      params.set("origin", terminals.from.name);
      params.set("destination", terminals.to.name);
    }
    const page = await apiRequest<Page<JourneySummary>>(`/journeys?${params}`, { signal });
    return page.items.map((j) => toTrip(routeId, j));
  },

  /** Creates the seat hold. Boarding / drop-off cities are resolved to the journey's stop ids. */
  async createBooking(input: BookingInput): Promise<Booking> {
    const details = await apiRequest<JourneyDetails>(`/journeys/${input.tripId}`);
    const byCity = (city: string) =>
      details.route.stops.find((s) => cityKey(s.city) === cityKey(city))?.id ?? null;

    const minors = input.passengers.filter((p) => p.isMinor).map((p) => p.fullName.trim());
    const notes = [input.notes?.trim(), minors.length ? `Minors: ${minors.join(", ")}` : ""]
      .filter(Boolean)
      .join("\n");

    return apiRequest<Booking>("/public/reservations", {
      method: "POST",
      body: {
        journeyId: input.tripId,
        boardingStopId: byCity(input.boardingCity),
        dropOffStopId: byCity(input.dropOffCity),
        passengers: input.passengers.map((p) => splitFullName(p.fullName)),
        contactName: input.passengers[0]?.fullName.trim() ?? "",
        contactPhone: input.contactPhone.trim(),
        contactEmail: input.contactEmail?.trim() || null,
        notes: notes || null,
      },
    });
  },

  /** The ticket with the fiscal invoice (PDF); available once the office has recorded the payment. */
  async downloadTicket(reservationNumber: string, phone: string): Promise<Blob> {
    return apiBlob("/public/reservations/ticket", {
      reservationNumber: reservationNumber.trim(),
      phone: phone.trim(),
    });
  },

  async lookupBooking(reservationNumber: string, phone: string): Promise<Booking> {
    return apiRequest<Booking>("/public/reservations/lookup", {
      method: "POST",
      body: { reservationNumber: reservationNumber.trim(), phone: phone.trim() },
    });
  },
};

export { ApiError };
