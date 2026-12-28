/**
 * API models: exact shapes of the Spring Boot REST API (/api/v1). UI code should prefer the
 * view models in each feature's `mappers.ts` when the API shape is not convenient for display.
 */
import type { Language, Permission, Role, Theme, UserStatus } from "./auth";

export type Uuid = string;
/** ISO-8601 instant in UTC, e.g. 2026-10-15T06:30:00Z */
export type IsoInstant = string;
/** ISO local date, e.g. 2026-10-15 */
export type IsoDate = string;

export interface ApiErrorDetail {
  field: string | null;
  code: string | null;
  message: string | null;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details: ApiErrorDetail[];
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message: string | null;
  error: ApiErrorBody | null;
  timestamp: IsoInstant;
}

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PageQuery {
  page?: number;
  size?: number;
  sort?: string;
}

// ---------------------------------------------------------------- users

export interface User {
  id: Uuid;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  status: UserStatus;
  roles: Role[];
  storeIds: Uuid[];
  preferredLanguage: Language;
  preferredTheme: Theme;
  lastLoginAt: IsoInstant | null;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  email: string;
  preferredLanguage: Language;
  preferredTheme: Theme;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface CreateUserRequest {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: Role;
  storeIds?: Uuid[];
  preferredLanguage?: Language;
}

export interface AdminUpdateUserRequest {
  email: string;
  firstName: string;
  lastName: string;
  preferredLanguage: Language;
  preferredTheme: Theme;
  storeIds?: Uuid[] | null;
}

export type { Permission, Role };

// ---------------------------------------------------------------- stores

export type StoreStatus = "ACTIVE" | "INACTIVE";

export interface Store {
  id: Uuid;
  code: string;
  name: string;
  address: string | null;
  city: string;
  country: string;
  timezone: string;
  status: StoreStatus;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

export interface StoreRequest {
  code?: string;
  name: string;
  address?: string;
  city: string;
  country: string;
  timezone: string;
}

// ---------------------------------------------------------------- buses

export type BusStatus = "ACTIVE" | "INACTIVE" | "MAINTENANCE";
export type BusType = "STANDARD" | "LUXURY" | "DOUBLE_DECKER" | "MINIBUS";
export type SeatPosition = "WINDOW" | "AISLE" | "MIDDLE";
export type SeatStatus = "ACTIVE" | "BLOCKED";

export interface Bus {
  id: Uuid;
  registrationNumber: string;
  name: string;
  type: BusType;
  capacity: number;
  status: BusStatus;
  storeId: Uuid;
  storeCode: string;
  seatCount: number;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

export interface SeatLayoutRequest {
  rows: number;
  columns: number;
  aisleAfterColumn?: number | null;
}

export interface BusRequest {
  registrationNumber: string;
  name: string;
  type: BusType;
  capacity: number;
  storeId: Uuid;
  layout?: SeatLayoutRequest | null;
  /** A known vehicle's seats instead of a grid (create only). */
  layoutPreset?: SeatLayoutPreset | null;
}

export type SeatLayoutPreset = "SPRINTER_TRANSFER_45";

export interface Seat {
  id: Uuid;
  seatNumber: string;
  rowNumber: number;
  columnNumber: number;
  position: SeatPosition;
  status: SeatStatus;
}

export interface SeatRequest {
  seatNumber: string;
  rowNumber: number;
  columnNumber: number;
  position: SeatPosition;
  status?: SeatStatus;
}

// ---------------------------------------------------------------- routes

export type RouteStatus = "ACTIVE" | "INACTIVE";

export interface RouteStop {
  id: Uuid;
  stopName: string;
  city: string;
  country: string;
  sequenceNumber: number;
  arrivalOffsetMinutes: number | null;
  departureOffsetMinutes: number | null;
  /** Price between Albania and this stop (either direction); null for Albanian stops. */
  fare: number | null;
}

export interface Route {
  id: Uuid;
  code: string;
  name: string;
  origin: string;
  destination: string;
  status: RouteStatus;
  stops: RouteStop[];
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

export type RouteStopRequest = Omit<RouteStop, "id">;

export interface RouteRequest {
  code?: string;
  name: string;
  origin: string;
  destination: string;
  stops?: RouteStopRequest[];
}

// ---------------------------------------------------------------- journeys

export type JourneyStatus = "SCHEDULED" | "BOARDING" | "DEPARTED" | "COMPLETED" | "CANCELLED";

export interface JourneySummary {
  id: Uuid;
  routeId: Uuid;
  routeCode: string;
  routeName: string;
  origin: string;
  destination: string;
  departureTime: IsoInstant;
  arrivalTime: IsoInstant;
  price: number;
  currency: string;
  status: JourneyStatus;
  busType: BusType;
  storeId: Uuid;
  availableSeats: number;
}

export interface JourneyStopInfo {
  id: Uuid;
  stopName: string;
  city: string;
  country: string;
  sequenceNumber: number;
  arrivalTime: IsoInstant | null;
  departureTime: IsoInstant | null;
  /** Price between Albania and this stop; null for Albanian stops. */
  fare: number | null;
}

export interface JourneyDetails {
  id: Uuid;
  status: JourneyStatus;
  departureTime: IsoInstant;
  arrivalTime: IsoInstant;
  price: number;
  currency: string;
  route: {
    id: Uuid;
    code: string;
    name: string;
    origin: string;
    destination: string;
    stops: JourneyStopInfo[];
  };
  bus: { id: Uuid; name: string; type: BusType; capacity: number };
  store: { id: Uuid; code: string; name: string; city: string };
  totalSeats: number;
  availableSeats: number;
}

/** Administrative journey view (management / staff lists). */
export interface Journey {
  id: Uuid;
  routeId: Uuid;
  routeCode: string;
  busId: Uuid;
  busRegistrationNumber: string;
  storeId: Uuid;
  storeCode: string;
  departureTime: IsoInstant;
  arrivalTime: IsoInstant;
  price: number;
  currency: string;
  status: JourneyStatus;
  availableSeats: number;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

export interface JourneyRequest {
  routeId: Uuid;
  busId: Uuid;
  storeId: Uuid;
  departureTime: IsoInstant;
  arrivalTime: IsoInstant;
  price: number;
  currency: string;
}

export interface JourneySearchParams extends PageQuery {
  origin?: string;
  destination?: string;
  date?: IsoDate;
  passengers?: number;
  minimumPrice?: number;
  maximumPrice?: number;
}

export interface ManagedJourneyParams extends PageQuery {
  storeId?: Uuid;
  routeId?: Uuid;
  status?: JourneyStatus;
  from?: IsoDate;
  to?: IsoDate;
}

/** SELECTED is reserved by the backend for future seat holds and is not returned today. */
export type SeatAvailabilityStatus = "AVAILABLE" | "SELECTED" | "RESERVED" | "BLOCKED";

export interface JourneySeat {
  seatId: Uuid;
  seatNumber: string;
  rowNumber: number;
  columnNumber: number;
  position: SeatPosition;
  status: SeatAvailabilityStatus;
}

export interface JourneySeatMap {
  journeyId: Uuid;
  rows: number;
  columns: number;
  availableSeats: number;
  seats: JourneySeat[];
}

// ---------------------------------------------------------------- reservations

/** PENDING = website booking holding its seats until `expiresAt`; EXPIRED = hold ran out, seats released. */
export type ReservationStatus =
  "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED" | "COMPLETED" | "NO_SHOW";

/** WEB = public website (no account), CUSTOMER = customer account, STAFF = office. */
export type ReservationSource = "WEB" | "CUSTOMER" | "STAFF";

/** Contact of a website booking. Phone is normalized (+<country><number>), i.e. the WhatsApp number. */
export interface ReservationContact {
  name: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
}

export interface ReservationStop {
  id: Uuid;
  stopName: string;
  city: string;
  country: string;
  sequenceNumber: number;
}

export interface PassengerRequest {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  dateOfBirth?: IsoDate;
  passportNumber?: string;
  /** The passenger's own stops (both or neither); default: the whole route. */
  boardingStopId?: Uuid;
  dropOffStopId?: Uuid;
  /** Extra luggage beyond the free allowance, charged by the kilo at the line's rate. */
  extraLuggageKg?: number;
}

export interface CreateReservationRequest {
  journeyId: Uuid;
  passengers: PassengerRequest[];
  seatIds: Uuid[];
  customerUserId?: Uuid;
}

export interface ReservationJourneyInfo {
  id: Uuid;
  routeCode: string;
  routeName: string;
  origin: string;
  destination: string;
  departureTime: IsoInstant;
  arrivalTime: IsoInstant;
  status: JourneyStatus;
  storeId: Uuid;
}

export interface Passenger {
  id: Uuid;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  dateOfBirth: IsoDate | null;
  passportNumber: string | null;
  boardingStop: ReservationStop | null;
  dropOffStop: ReservationStop | null;
  /** Null for bookings made before per-passenger fares. */
  fare: number | null;
  extraLuggageKg: number;
  luggageFee: number;
  seatId: Uuid;
  seatNumber: string;
}

export interface Reservation {
  id: Uuid;
  reservationNumber: string;
  status: ReservationStatus;
  source: ReservationSource;
  userId: Uuid | null;
  /** Null for website bookings. */
  createdBy: Uuid | null;
  journey: ReservationJourneyInfo;
  passengers: Passenger[];
  totalAmount: number;
  currency: string;
  ticketNumber: string | null;
  contact: ReservationContact | null;
  boardingStop: ReservationStop | null;
  dropOffStop: ReservationStop | null;
  /** End of the seat hold while PENDING. */
  expiresAt: IsoInstant | null;
  confirmedAt: IsoInstant | null;
  createdAt: IsoInstant;
  cancelledAt: IsoInstant | null;
}

export interface ReservationSummary {
  id: Uuid;
  reservationNumber: string;
  status: ReservationStatus;
  source: ReservationSource;
  userId: Uuid | null;
  journey: ReservationJourneyInfo;
  totalAmount: number;
  currency: string;
  contact: ReservationContact | null;
  boardingStop: ReservationStop | null;
  dropOffStop: ReservationStop | null;
  expiresAt: IsoInstant | null;
  createdAt: IsoInstant;
  cancelledAt: IsoInstant | null;
}

export interface ReservationListParams extends PageQuery {
  status?: ReservationStatus;
  date?: IsoDate;
  journeyId?: Uuid;
  storeId?: Uuid;
  reservationNumber?: string;
}

// ---------------------------------------------------------------- tickets / check-in

export type TicketStatus = "ACTIVE" | "USED" | "CANCELLED";

export interface Ticket {
  ticketNumber: string;
  reservationNumber: string;
  status: TicketStatus;
  reservationStatus: ReservationStatus;
  issuedAt: IsoInstant;
  qrPayload: string;
  journey: ReservationJourneyInfo;
  passengers: Passenger[];
}

export type CheckInStatus = "CHECKED_IN" | "CANCELLED";

export interface CheckIn {
  ticketNumber: string;
  reservationNumber: string;
  ticketStatus: TicketStatus;
  reservationStatus: ReservationStatus;
  checkInStatus: CheckInStatus | null;
  checkInId: Uuid | null;
  checkedInAt: IsoInstant | null;
  checkedInBy: Uuid | null;
  journey: ReservationJourneyInfo;
  passengers: Passenger[];
}

export interface CheckInRequest {
  ticketNumber?: string;
  qrPayload?: string;
}

// ---------------------------------------------------------------- reports

export interface ReportFilter {
  from?: IsoDate;
  to?: IsoDate;
  storeId?: Uuid;
  routeId?: Uuid;
  journeyId?: Uuid;
  status?: string;
}

export interface CurrencyAmount {
  currency: string;
  amount: number;
}

export interface ReservationReport {
  from: IsoDate | null;
  to: IsoDate | null;
  totalReservations: number;
  totalSeats: number;
  byStatus: {
    status: ReservationStatus;
    currency: string;
    reservations: number;
    seats: number;
    amount: number;
  }[];
  revenue: CurrencyAmount[];
}

export interface JourneyReportRow {
  journeyId: Uuid;
  routeCode: string;
  storeCode: string;
  departureTime: IsoInstant;
  status: JourneyStatus;
  capacity: number;
  seatsSold: number;
  utilizationPercent: number;
  reservations: number;
  revenue: number;
  currency: string;
}

export interface SeatUtilizationRow {
  routeId: Uuid;
  routeCode: string;
  routeName: string;
  journeys: number;
  capacity: number;
  seatsSold: number;
  utilizationPercent: number;
}

export type PaymentMethod = "CASH" | "CARD";
export type FiscalStatus = "NOT_FISCALIZED" | "PENDING" | "FISCALIZED";

/** Fiscal receipt of a paid reservation (Albania). iic = NSLF, fic = NIVF. */
export interface Receipt {
  id: Uuid;
  /** One of reservationId and shipmentId is set. */
  reservationId: Uuid | null;
  shipmentId: Uuid | null;
  receiptNumber: string;
  issuedAt: string;
  sellerNuis: string;
  businessUnitCode: string;
  tcrCode: string;
  softwareCode: string;
  operatorCode: string;
  paymentMethod: PaymentMethod;
  currency: string;
  exchangeRate: number | null;
  netAmount: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  vatExemption: string | null;
  iic: string | null;
  fic: string | null;
  fiscalStatus: FiscalStatus;
  verifyUrl: string | null;
}

/** Website visitors; a visitor is counted once per day (no cookies, anonymized IPs). */
export interface VisitorDay {
  date: string;
  visitors: number;
  pageViews: number;
}

export interface VisitorReport {
  today: VisitorDay;
  lastDays: VisitorDay[];
  last30Days: { from: string; to: string; visitors: number; pageViews: number };
  /** country = ISO 3166-1 alpha-2, null when unknown */
  countries: { country: string | null; visitors: number }[];
  topPages: { path: string; views: number }[];
  devices: { device: "MOBILE" | "TABLET" | "DESKTOP"; visitors: number }[];
}

export interface StoreReportRow {
  storeId: Uuid;
  storeCode: string;
  storeName: string;
  journeys: number;
  reservations: number;
  cancelledReservations: number;
  seatsSold: number;
  checkIns: number;
  revenue: CurrencyAmount[];
}

/** Counter sale: the booking and its payment in one step. */
export interface SaleRequest {
  reservation: CreateReservationRequest;
  paymentMethod: PaymentMethod;
}

export interface SaleResponse {
  reservation: Reservation;
  receipt: Receipt;
}

export type ShipmentStatus = "REQUESTED" | "ACCEPTED" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED";

export interface Shipment {
  id: Uuid;
  shipmentNumber: string;
  status: ShipmentStatus;
  source: "WEB" | "STAFF";
  senderFirstName: string;
  senderLastName: string;
  senderPassport: string | null;
  senderPhone: string;
  receiverName: string | null;
  receiverPhone: string | null;
  description: string;
  weightKg: number;
  originCity: string;
  destinationCity: string;
  lineCountry: "IT" | "FR";
  ratePerKg: number;
  amount: number;
  currency: string;
  journey: {
    id: Uuid;
    routeName: string;
    departureTime: IsoInstant | null;
    busRegistration: string | null;
  } | null;
  notes: string | null;
  paid: boolean;
  receipt: Receipt | null;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

export interface ShipmentRequest {
  senderFirstName: string;
  senderLastName: string;
  senderPassport?: string;
  senderPhone: string;
  receiverName?: string;
  receiverPhone?: string;
  description: string;
  weightKg: number;
  originCity: string;
  originCountry: string;
  destinationCity: string;
  destinationCountry: string;
  journeyId?: Uuid;
  notes?: string;
}

export interface ShipmentListParams {
  status?: ShipmentStatus;
  q?: string;
  page?: number;
  size?: number;
}
