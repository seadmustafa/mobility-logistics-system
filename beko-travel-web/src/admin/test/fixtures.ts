import type { CurrentUser, Permission, Role } from "@admin/types/auth";
import type {
  Receipt,
  JourneyDetails,
  JourneySeat,
  JourneySummary,
  Reservation,
  ReservationSummary,
  Shipment,
} from "@admin/types/api";

export const API = `${window.location.origin}/api/v1`;

const USER_PERMS: Permission[] = [
  "USER_VIEW_SELF",
  "USER_UPDATE_SELF",
  "JOURNEY_VIEW",
  "ROUTE_VIEW",
  "RESERVATION_CREATE",
  "RESERVATION_VIEW_SELF",
  "RESERVATION_CANCEL_SELF",
];
const MANAGER_PERMS: Permission[] = [
  ...USER_PERMS,
  "STORE_VIEW",
  "BUS_VIEW",
  "RESERVATION_VIEW",
  "RESERVATION_CANCEL",
  "RESERVATION_CONFIRM",
  "PAYMENT_RECORD",
  "SHIPMENT_MANAGE",
  "CHECKIN_VIEW",
  "CHECKIN_EXECUTE",
  "REPORT_VIEW",
];
const ADMIN_PERMS: Permission[] = [
  ...MANAGER_PERMS,
  "USER_MANAGE",
  "STORE_MANAGE",
  "BUS_MANAGE",
  "ROUTE_MANAGE",
  "JOURNEY_CREATE",
  "JOURNEY_UPDATE",
  "JOURNEY_CANCEL",
  "AUDIT_VIEW",
  "SYSTEM_MANAGE",
];

export const STORE_ID = "store-tir";

export const USERS: Record<Role, CurrentUser> = {
  USER: {
    id: "u-user",
    username: "user",
    email: "john@example.com",
    firstName: "John",
    lastName: "Doe",
    roles: ["USER"],
    permissions: USER_PERMS,
    storeIds: [],
    preferredLanguage: "en",
    preferredTheme: "SYSTEM",
  },
  STORE_MANAGER: {
    id: "u-manager",
    username: "manager",
    email: "marco@example.com",
    firstName: "Marco",
    lastName: "Rossi",
    roles: ["STORE_MANAGER"],
    permissions: MANAGER_PERMS,
    storeIds: [STORE_ID],
    preferredLanguage: "en",
    preferredTheme: "SYSTEM",
  },
  ADMIN: {
    id: "u-admin",
    username: "admin",
    email: "ada@example.com",
    firstName: "Ada",
    lastName: "Admin",
    roles: ["ADMIN"],
    permissions: ADMIN_PERMS,
    storeIds: [],
    preferredLanguage: "en",
    preferredTheme: "SYSTEM",
  },
};

const inDays = (d: number, h = 6) => {
  const date = new Date();
  date.setDate(date.getDate() + d);
  date.setHours(h, 30, 0, 0);
  return date.toISOString();
};

export const JOURNEY_ID = "journey-1";
export const DEPARTURE = inDays(5);
export const ARRIVAL = inDays(5, 17);

export const journeySummary: JourneySummary = {
  id: JOURNEY_ID,
  routeId: "route-1",
  routeCode: "TIR-ROM",
  routeName: "Tirana – Rome",
  origin: "Tirana",
  destination: "Rome",
  departureTime: DEPARTURE,
  arrivalTime: ARRIVAL,
  price: 45,
  currency: "EUR",
  status: "SCHEDULED",
  busType: "STANDARD",
  storeId: STORE_ID,
  availableSeats: 3,
};

export const journeyDetails: JourneyDetails = {
  id: JOURNEY_ID,
  status: "SCHEDULED",
  departureTime: DEPARTURE,
  arrivalTime: ARRIVAL,
  price: 45,
  currency: "EUR",
  route: {
    id: "route-1",
    code: "TIR-ROM",
    name: "Tirana – Rome",
    origin: "Tirana",
    destination: "Rome",
    stops: [
      {
        id: "stop-tir",
        fare: null,
        stopName: "Tirana Central",
        city: "Tirana",
        country: "AL",
        sequenceNumber: 1,
        arrivalTime: null,
        departureTime: DEPARTURE,
      },
      {
        id: "stop-dur",
        fare: null,
        stopName: "Durrës Port",
        city: "Durrës",
        country: "AL",
        sequenceNumber: 2,
        arrivalTime: DEPARTURE,
        departureTime: DEPARTURE,
      },
      {
        id: "stop-rom",
        fare: 70,
        stopName: "Roma Tiburtina",
        city: "Rome",
        country: "IT",
        sequenceNumber: 3,
        arrivalTime: ARRIVAL,
        departureTime: null,
      },
    ],
  },
  bus: { id: "bus-1", name: "Beko Express", type: "STANDARD", capacity: 4 },
  store: { id: STORE_ID, code: "TIR", name: "Tirana Terminal", city: "Tirana" },
  totalSeats: 4,
  availableSeats: 3,
};

const seat = (n: string, row: number, col: number, status: JourneySeat["status"]): JourneySeat => ({
  seatId: `seat-${n}`,
  seatNumber: n,
  rowNumber: row,
  columnNumber: col,
  position: col === 1 || col === 4 ? "WINDOW" : "AISLE",
  status,
});

export function initialSeats(): JourneySeat[] {
  return [
    seat("1A", 1, 1, "AVAILABLE"),
    seat("1B", 1, 2, "AVAILABLE"),
    seat("1C", 1, 3, "RESERVED"),
    seat("1D", 1, 4, "AVAILABLE"),
  ];
}

export function makeReservation(overrides: Partial<Reservation> = {}): Reservation {
  return {
    id: "res-1",
    reservationNumber: "RES-20261001-000123",
    status: "CONFIRMED",
    source: "CUSTOMER",
    userId: "u-user",
    createdBy: "u-user",
    journey: {
      id: JOURNEY_ID,
      routeCode: "TIR-ROM",
      routeName: "Tirana – Rome",
      origin: "Tirana",
      destination: "Rome",
      departureTime: DEPARTURE,
      arrivalTime: ARRIVAL,
      status: "SCHEDULED",
      storeId: STORE_ID,
    },
    passengers: [
      {
        id: "p1",
        firstName: "John",
        lastName: "Doe",
        email: "john@example.com",
        phone: null,
        dateOfBirth: null,
        passportNumber: null,
        boardingStop: null,
        dropOffStop: null,
        fare: 45,
        extraLuggageKg: 0,
        luggageFee: 0,
        seatId: "seat-1A",
        seatNumber: "1A",
      },
    ],
    totalAmount: 45,
    currency: "EUR",
    ticketNumber: "TKT-20261001-000123",
    contact: null,
    boardingStop: null,
    dropOffStop: null,
    expiresAt: null,
    confirmedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    cancelledAt: null,
    ...overrides,
  };
}

export function toSummary(r: Reservation): ReservationSummary {
  return {
    id: r.id,
    reservationNumber: r.reservationNumber,
    status: r.status,
    source: r.source,
    userId: r.userId,
    journey: r.journey,
    totalAmount: r.totalAmount,
    currency: r.currency,
    contact: r.contact,
    boardingStop: r.boardingStop,
    dropOffStop: r.dropOffStop,
    expiresAt: r.expiresAt,
    createdAt: r.createdAt,
    cancelledAt: r.cancelledAt,
  };
}

/** Mutable in-memory backend state for one test. */
export const db = {
  seats: initialSeats(),
  reservations: [] as Reservation[],
  receipts: {} as Record<string, Receipt>,
  shipments: [] as Shipment[],
};

export function resetDb() {
  db.seats = initialSeats();
  db.reservations = [];
  db.receipts = {};
  db.shipments = [];
}

export function makeShipment(overrides: Partial<Shipment> = {}): Shipment {
  return {
    id: "shp-1",
    shipmentNumber: "SHP-20261210-000001",
    status: "REQUESTED",
    source: "WEB",
    senderFirstName: "Arta",
    senderLastName: "Hoxha",
    senderPassport: "BA1234567",
    senderPhone: "+393331234567",
    receiverName: null,
    receiverPhone: null,
    description: "2 valixhe me rroba",
    weightKg: 30,
    originCity: "Shkodër",
    destinationCity: "Lyon",
    lineCountry: "FR",
    ratePerKg: 2,
    amount: 60,
    currency: "EUR",
    journey: null,
    notes: null,
    paid: false,
    receipt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

/** A website booking waiting for WhatsApp confirmation (seats held, no ticket yet). */
export function makeHold(overrides: Partial<Reservation> = {}): Reservation {
  return makeReservation({
    id: "res-hold",
    reservationNumber: "RES-20261001-000200",
    status: "PENDING",
    source: "WEB",
    userId: null,
    createdBy: null,
    ticketNumber: null,
    confirmedAt: null,
    expiresAt: new Date(Date.now() + 90 * 60_000).toISOString(),
    contact: {
      name: "Arta Hoxha",
      phone: "+355691112233",
      email: null,
      notes: "Minors: Besa Hoxha",
    },
    boardingStop: {
      id: "stop-shk",
      stopName: "Shkodër",
      city: "Shkodër",
      country: "AL",
      sequenceNumber: 4,
    },
    dropOffStop: {
      id: "stop-mil",
      stopName: "Milano",
      city: "Milano",
      country: "IT",
      sequenceNumber: 17,
    },
    ...overrides,
  });
}
