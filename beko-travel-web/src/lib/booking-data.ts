import type { Lang } from "@/lib/i18n";
import type { Direction, Route, Stop } from "@/lib/booking-types";

// Route.label only ships al/en/it copy (per the booking API contract); German falls
// back to English until the contract grows a "de" field.
export function routeLabelLang(lang: Lang): "al" | "en" | "it" {
  if (lang === "sq") return "al";
  if (lang === "it") return "it";
  return "en";
}

// Real network, two lines out of Albania — see the printed rate cards. Departure
// points in Albania are shared by both lines; each line then serves its own
// country's stops. There is no cross-country stop (no France stop on the Italy
// line and vice versa).
const ALBANIA_STOPS_RAW = [
  { code: "DUR", name: "Durrës", country: "AL" },
  { code: "TIA", name: "Tiranë", country: "AL" },
  { code: "LEZ", name: "Lezhë", country: "AL" },
  { code: "SHK", name: "Shkodër", country: "AL" },
];

const ITALY_STOPS_RAW = [
  { code: "TRS", name: "Trieste", country: "IT" },
  { code: "UDI", name: "Udine", country: "IT" },
  { code: "POR", name: "Pordenone", country: "IT" },
  { code: "PTG", name: "Portogruaro", country: "IT" },
  { code: "TRV", name: "Treviso", country: "IT" },
  { code: "VEN", name: "Venezia", country: "IT" },
  { code: "PAD", name: "Padova", country: "IT" },
  { code: "VIC", name: "Vicenza", country: "IT" },
  { code: "VRN", name: "Verona", country: "IT" },
  { code: "BRE", name: "Brescia", country: "IT" },
  { code: "DAL", name: "Dalmine", country: "IT" },
  { code: "BER", name: "Bergamo", country: "IT" },
  { code: "MIL", name: "Milano", country: "IT" },
  { code: "VAR", name: "Varese", country: "IT" },
];

const FRANCE_STOPS_RAW = [
  { code: "ANM", name: "Annemasse", country: "FR" },
  { code: "GNV", name: "Genève", country: "FR" },
  { code: "BOU", name: "Bourg-en-Bresse", country: "FR" },
  { code: "ALB", name: "Albertville", country: "FR" },
  { code: "CHB", name: "Chambéry", country: "FR" },
  { code: "GRE", name: "Grenoble", country: "FR" },
  { code: "LYO", name: "Lyon", country: "FR" },
  { code: "STE", name: "Saint-Étienne", country: "FR" },
  { code: "ROA", name: "Roanne", country: "FR" },
];

export const ALBANIA_STOPS = ALBANIA_STOPS_RAW;

/** Same limit as the backend (app.booking.max-seats-per-reservation). */
export const MAX_PASSENGERS = 10;

function buildStops(order: { code: string; name: string; country: string }[]): Stop[] {
  // Booking screens no longer surface a schedule of times, only the day of travel —
  // the offset only needs to preserve stop order, not model real drive time.
  return order.map((s, i) => ({ ...s, sequence: i, offsetMinutesFromDeparture: i * 30 }));
}

export const ROUTES: Route[] = [
  {
    id: "it-outbound",
    direction: "OUTBOUND",
    label: { al: "Shqipëri → Itali", en: "Albania → Italy", it: "Albania → Italia" },
  },
  {
    id: "it-return",
    direction: "RETURN",
    label: { al: "Itali → Shqipëri", en: "Italy → Albania", it: "Italia → Albania" },
  },
  {
    id: "fr-outbound",
    direction: "OUTBOUND",
    label: { al: "Shqipëri → Francë", en: "Albania → France", it: "Albania → Francia" },
  },
  {
    id: "fr-return",
    direction: "RETURN",
    label: { al: "Francë → Shqipëri", en: "France → Albania", it: "Francia → Albania" },
  },
];

const STOPS_BY_ROUTE: Record<string, Stop[]> = {
  "it-outbound": buildStops([...ALBANIA_STOPS_RAW, ...ITALY_STOPS_RAW]),
  "it-return": buildStops([...ITALY_STOPS_RAW].reverse().concat([...ALBANIA_STOPS_RAW].reverse())),
  "fr-outbound": buildStops([...ALBANIA_STOPS_RAW, ...FRANCE_STOPS_RAW]),
  "fr-return": buildStops([...FRANCE_STOPS_RAW].reverse().concat([...ALBANIA_STOPS_RAW].reverse())),
};

// Stop codes are shared across a line's two directions (same physical stop), so a
// lookup built from the outbound variants resolves any code — handy for admin
// screens that only have a bare stop code on hand.
export const ALL_STOPS_BY_CODE: Record<string, Stop> = Object.fromEntries(
  [...STOPS_BY_ROUTE["it-outbound"], ...STOPS_BY_ROUTE["fr-outbound"]].map((s) => [s.code, s]),
);

export function getRouteById(routeId: string): Route | undefined {
  return ROUTES.find((r) => r.id === routeId);
}

export function getStopsForRoute(routeId: string): Stop[] {
  return STOPS_BY_ROUTE[routeId] ?? [];
}

export interface BookableDestination {
  code: string;
  name: string;
  country: "IT" | "FR";
}

// Every non-Albania stop a traveler can pick as "the other end" of their trip —
// this is the single source of truth for "where do we actually go", shared by the
// homepage and the booking wizard's own destination picker. Which physical route
// (it-outbound vs it-return, etc.) it resolves to depends on travel direction, since
// the line runs both ways — see routeIdFor.
export const BOOKABLE_DESTINATIONS: BookableDestination[] = [
  ...ITALY_STOPS_RAW.map((s) => ({ code: s.code, name: s.name, country: "IT" as const })),
  ...FRANCE_STOPS_RAW.map((s) => ({ code: s.code, name: s.name, country: "FR" as const })),
];

export function routeIdFor(country: "IT" | "FR", direction: Direction): string {
  const prefix = country === "IT" ? "it" : "fr";
  return `${prefix}-${direction === "OUTBOUND" ? "outbound" : "return"}`;
}

export function resolveForeignStop(code: string | undefined): BookableDestination | undefined {
  if (!code) return undefined;
  return BOOKABLE_DESTINATIONS.find((d) => d.code === code);
}

/** First and last stop of a line direction: searching between them lists every departure of that route. */
export function routeTerminals(routeId: string): { from: Stop; to: Stop } | undefined {
  const stops = getStopsForRoute(routeId);
  if (stops.length < 2) return undefined;
  return { from: stops[0], to: stops[stops.length - 1] };
}

/** Normalizes a city name for matching website stops against backend stops ("Tiranë" = "tirane"). */
export function cityKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}
