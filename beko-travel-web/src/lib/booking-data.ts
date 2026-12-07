import type { Lang } from "@/lib/i18n";
import type { Direction, Route, Stop } from "@/lib/booking-types";

// Route.label only ships al/en/it copy (per the booking API contract); German falls
// back to English until the contract grows a "de" field.
export function routeLabelLang(lang: Lang): "al" | "en" | "it" {
  if (lang === "sq") return "al";
  if (lang === "it") return "it";
  return "en";
}

// Real network, two lines out of Albania. Departure points in Albania are shared by
// both lines; each line then serves its own country's stops. There is no
// cross-country stop (no France stop on the Italy line and vice versa).
// Every Albanian stop of either line, in road order. Each line serves its own subset:
// see ALBANIA_STOPS_BY_LINE.
const ALBANIA_STOPS_RAW = [
  { code: "DUR", name: "Durrës", country: "AL" },
  { code: "TIA", name: "Tiranë", country: "AL" },
  { code: "FKR", name: "Fush-Krujë", country: "AL" },
  { code: "LAC", name: "Laç", country: "AL" },
  { code: "LEZ", name: "Lezhë", country: "AL" },
  { code: "SHK", name: "Shkodër", country: "AL" },
];

// Italy line, Durrës → Ventimiglia order (operator timetable, July 2026).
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
  { code: "ALE", name: "Alessandria", country: "IT" },
  { code: "AST", name: "Asti", country: "IT" },
  { code: "TRN", name: "Torino", country: "IT" },
  { code: "GEN", name: "Genova", country: "IT" },
  { code: "SAV", name: "Savona", country: "IT" },
  { code: "SRM", name: "Sanremo", country: "IT" },
  { code: "VTM", name: "Ventimiglia", country: "IT" },
];

// France line (operator flyer), Tiranë → Roanne order. Genève is in Switzerland but belongs to
// this line, so it is grouped with France on the website.
const FRANCE_STOPS_RAW = [
  { code: "ANM", name: "Annemasse", country: "FR" },
  { code: "GNV", name: "Genève", country: "FR" },
  { code: "BOU", name: "Bourg-en-Bresse", country: "FR" },
  { code: "LYO", name: "Lyon", country: "FR" },
  { code: "STE", name: "Saint-Étienne", country: "FR" },
  { code: "ROA", name: "Roanne", country: "FR" },
];

/** All Albanian stops (both lines). Use albaniaStopsFor() when the line is known. */
export const ALBANIA_STOPS = ALBANIA_STOPS_RAW;

const ALBANIA_STOPS_BY_LINE: Record<"IT" | "FR", string[]> = {
  IT: ["DUR", "TIA", "LEZ", "SHK"],
  FR: ["TIA", "FKR", "LAC", "LEZ", "SHK"],
};

/** The Albanian stops a line serves, in road order. */
export function albaniaStopsFor(country: "IT" | "FR") {
  return ALBANIA_STOPS_RAW.filter((s) => ALBANIA_STOPS_BY_LINE[country].includes(s.code));
}

/** Same limit as the backend (app.booking.max-seats-per-reservation). */
export const MAX_PASSENGERS = 10;

type RawStop = { code: string; name: string; country: string };

const BY_CODE: Record<string, RawStop> = Object.fromEntries(
  [...ALBANIA_STOPS_RAW, ...ITALY_STOPS_RAW, ...FRANCE_STOPS_RAW].map((s) => [s.code, s]),
);

/**
 * A line direction from [stop code, minutes after the first departure] pairs. The backend
 * (route_stops, Flyway V14) is the source of truth for times; these copies only order the
 * pickers and must list the same cities in the same order.
 */
function timedStops(timetable: [string, number][]): Stop[] {
  return timetable.map(([code, minutes], i) => ({
    ...BY_CODE[code],
    sequence: i,
    offsetMinutesFromDeparture: minutes,
  }));
}

// Durrës 18:00 → Ventimiglia 04:35 two days later: departure at each stop, arrival at the last.
const ITALY_OUTBOUND: [string, number][] = [
  ["DUR", 0],
  ["TIA", 45],
  ["LEZ", 110],
  ["SHK", 155],
  ["TRS", 950],
  ["UDI", 1015],
  ["POR", 1085],
  ["PTG", 1120],
  ["TRV", 1175],
  ["VEN", 1210],
  ["PAD", 1255],
  ["VIC", 1295],
  ["VRN", 1350],
  ["BRE", 1410],
  ["DAL", 1470],
  ["BER", 1485],
  ["MIL", 1540],
  ["VAR", 1585],
  ["ALE", 1700],
  ["AST", 1735],
  ["TRN", 1780],
  ["GEN", 1905],
  ["SAV", 1955],
  ["SRM", 2045],
  ["VTM", 2075],
];

// Ventimiglia 18:00 → Durrës 04:35 two days later. Not simply the reverse: in Piedmont the
// coach runs Torino → Asti → Alessandria → Varese → Milano.
const ITALY_RETURN: [string, number][] = [
  ["VTM", 0],
  ["SRM", 35],
  ["SAV", 125],
  ["GEN", 175],
  ["TRN", 300],
  ["AST", 345],
  ["ALE", 380],
  ["VAR", 495],
  ["MIL", 540],
  ["BER", 595],
  ["DAL", 610],
  ["BRE", 670],
  ["VRN", 730],
  ["VIC", 785],
  ["PAD", 825],
  ["VEN", 870],
  ["TRV", 905],
  ["PTG", 960],
  ["POR", 995],
  ["UDI", 1065],
  ["TRS", 1130],
  ["SHK", 1925],
  ["LEZ", 1970],
  ["TIA", 2035],
  ["DUR", 2075],
];

// Tiranë 18:00 → Roanne. ESTIMATED times (the flyer has no timetable); must match Flyway V15.
const FRANCE_OUTBOUND: [string, number][] = [
  ["TIA", 0],
  ["FKR", 25],
  ["LAC", 45],
  ["LEZ", 70],
  ["SHK", 115],
  ["ANM", 1455],
  ["GNV", 1490],
  ["BOU", 1600],
  ["LYO", 1680],
  ["STE", 1755],
  ["ROA", 1840],
];

// Roanne 18:00 → Tiranë. ESTIMATED times; must match Flyway V15.
const FRANCE_RETURN: [string, number][] = [
  ["ROA", 0],
  ["STE", 95],
  ["LYO", 175],
  ["BOU", 250],
  ["GNV", 360],
  ["ANM", 395],
  ["SHK", 1730],
  ["LEZ", 1775],
  ["LAC", 1800],
  ["FKR", 1820],
  ["TIA", 1840],
];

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
  "it-outbound": timedStops(ITALY_OUTBOUND),
  "it-return": timedStops(ITALY_RETURN),
  "fr-outbound": timedStops(FRANCE_OUTBOUND),
  "fr-return": timedStops(FRANCE_RETURN),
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
  /** One-way fare per seat between Albania and this stop, either direction (EUR). */
  fare: number;
}

/**
 * Fares by stop abroad, the same in both directions (backend: route_stops.fare, Flyway V18):
 * Italy up to Brescia (included) €60, beyond Brescia €70; France line (with Genève) €120.
 */
export const FARE_CURRENCY = "EUR";
const ITALY_LOWER_FARE_UNTIL = "BRE";

function fareFor(code: string, country: "IT" | "FR"): number {
  if (country === "FR") return 120;
  const index = ITALY_STOPS_RAW.findIndex((s) => s.code === code);
  const limit = ITALY_STOPS_RAW.findIndex((s) => s.code === ITALY_LOWER_FARE_UNTIL);
  return index <= limit ? 60 : 70;
}

// Every non-Albania stop a traveler can pick as "the other end" of their trip —
// this is the single source of truth for "where do we actually go", shared by the
// homepage and the booking wizard's own destination picker. Which physical route
// (it-outbound vs it-return, etc.) it resolves to depends on travel direction, since
// the line runs both ways — see routeIdFor.
export const BOOKABLE_DESTINATIONS: BookableDestination[] = [
  ...ITALY_STOPS_RAW.map((s) => ({
    code: s.code,
    name: s.name,
    country: "IT" as const,
    fare: fareFor(s.code, "IT"),
  })),
  ...FRANCE_STOPS_RAW.map((s) => ({
    code: s.code,
    name: s.name,
    country: "FR" as const,
    fare: fareFor(s.code, "FR"),
  })),
];

/** Lowest fare of a line (for "from €60" labels). */
export function lowestFare(country: "IT" | "FR"): number {
  return Math.min(...BOOKABLE_DESTINATIONS.filter((d) => d.country === country).map((d) => d.fare));
}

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
