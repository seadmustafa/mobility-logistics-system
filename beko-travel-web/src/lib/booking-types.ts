// Website booking model. Network catalog (routes and stops) is static marketing data in
// booking-data.ts; trips, availability and bookings come from the backend (booking-api.ts).

export type Direction = "OUTBOUND" | "RETURN";

export interface Route {
  id: string;
  direction: Direction;
  label: { al: string; en: string; it: string };
}

export interface Stop {
  code: string;
  name: string;
  country: string;
  sequence: number;
  offsetMinutesFromDeparture: number;
}

/** One departure (a backend journey). */
export interface Trip {
  id: string;
  routeId: string;
  /** Travel day in Albania's time zone (YYYY-MM-DD). */
  serviceDate: string;
  /** At the line's first and last stop. */
  departureTime: string;
  arrivalTime: string;
  /** When the coach leaves the traveller's boarding stop (the first stop until one is chosen). */
  boardingTime: string;
  /** When it reaches the traveller's drop-off stop, if known. */
  dropOffTime: string | null;
  capacityRemaining: number;
  price: number;
  currency: string;
}

export interface PassengerDraft {
  fullName: string;
  isMinor: boolean;
}

export interface BookingInput {
  tripId: string;
  /** City names as on the website; matched to the journey's stops. */
  boardingCity: string;
  dropOffCity: string;
  passengers: PassengerDraft[];
  contactPhone: string;
  contactEmail?: string;
  notes?: string;
}

export type BookingStatus =
  "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED" | "COMPLETED" | "NO_SHOW";

export interface BookingStop {
  id: string;
  stopName: string;
  city: string;
  country: string;
  sequenceNumber: number;
  /** The coach's times at this stop on the booked departure. */
  arrivalTime: string | null;
  departureTime: string | null;
}

/** What the backend returns for a website booking (create and lookup). */
export interface Booking {
  reservationNumber: string;
  status: BookingStatus;
  /** End of the seat hold while PENDING. */
  expiresAt: string | null;
  journey: {
    id: string;
    routeCode: string;
    routeName: string;
    origin: string;
    destination: string;
    departureTime: string;
    arrivalTime: string;
  };
  boardingStop: BookingStop | null;
  dropOffStop: BookingStop | null;
  passengers: { firstName: string; lastName: string; seatNumber: string }[];
  totalAmount: number;
  currency: string;
  contactName: string;
  contactPhone: string;
  ticketNumber: string | null;
  createdAt: string;
  /** Payment recorded by the office: the ticket PDF can be downloaded. */
  paid: boolean;
}
