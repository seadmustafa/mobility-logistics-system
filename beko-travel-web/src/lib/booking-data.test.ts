import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  BOOKABLE_DESTINATIONS,
  albaniaStopsFor,
  lowestFare,
  getStopsForRoute,
  resolveForeignStop,
  routeTerminals,
} from "@/lib/booking-data";
import { boardingTimeOf } from "@/lib/booking-format";
import type { Booking } from "@/lib/booking-types";

// The backend's Flyway script that creates the Italy line. The website finds departures and stops by city
// name, so its catalog must list the same cities in the same order (and, as a copy, the same times).
const MIGRATIONS = resolve(
  __dirname,
  "../../../bus-reservation-backend/src/main/resources/db/migration",
);
const ITALY_SQL = resolve(MIGRATIONS, "V14__durres_ventimiglia_line.sql");
const FRANCE_SQL = resolve(MIGRATIONS, "V15__tirana_roanne_line.sql");

/** Rows of one VALUES block: [city, departure minutes or, at the last stop, arrival minutes]. */
function migrationStops(routeCode: string): [string, number][] {
  const sql = readFileSync(ITALY_SQL, "utf8");
  const blocks = sql.split("INSERT INTO tmp_line_stops").slice(1);
  const block = blocks.find((b) => b.includes(`route_code = '${routeCode}'`));
  if (!block) throw new Error(`No stops for ${routeCode} in ${ITALY_SQL}`);
  const rows = [
    ...block.matchAll(/\('([^']+)', '([^']+)', '(\w\w)', (\d+), (NULL|\d+), (NULL|\d+)\)/g),
  ];
  return rows.map((r) => [r[2], Number(r[6] === "NULL" ? r[5] : r[6])]);
}

describe("Italy line catalog", () => {
  it.each([
    ["it-outbound", "DUR-VTM"],
    ["it-return", "VTM-DUR"],
  ])("%s matches the backend route %s stop by stop", (routeId, routeCode) => {
    const website = getStopsForRoute(routeId).map((s) => [s.name, s.offsetMinutesFromDeparture]);
    expect(website).toEqual(migrationStops(routeCode));
  });

  it("runs Durrës ↔ Ventimiglia in both directions", () => {
    expect(routeTerminals("it-outbound")).toMatchObject({
      from: { name: "Durrës" },
      to: { name: "Ventimiglia" },
    });
    expect(routeTerminals("it-return")).toMatchObject({
      from: { name: "Ventimiglia" },
      to: { name: "Durrës" },
    });
  });

  it("offers the new Ligurian and Piedmont stops as destinations", () => {
    for (const code of ["ALE", "AST", "TRN", "GEN", "SAV", "SRM", "VTM"]) {
      expect(resolveForeignStop(code)?.country).toBe("IT");
    }
  });
});

/** V20 moves every stop after the long crossing 240 minutes later: abroad going out, Albania coming back. */
const FRANCE_V20_SHIFT = 240;
const FRANCE_V20_SQL = resolve(MIGRATIONS, "V20__france_line_longer_trip.sql");

/** France line rows of V15 ('CODE', 'city', 'CC', seq, arrival|NULL, departure|NULL), as moved by V20. */
function franceStops(routeCode: string): [string, number][] {
  const sql = readFileSync(FRANCE_SQL, "utf8");
  expect(readFileSync(FRANCE_V20_SQL, "utf8")).toContain(`+ ${FRANCE_V20_SHIFT}`);
  const rows = [
    ...sql.matchAll(/\('([A-Z-]+)', '([^']+)', '(\w\w)', (\d+), (NULL|\d+), (NULL|\d+)\)/g),
  ];
  return rows
    .filter((r) => r[1] === routeCode)
    .map((r) => {
      const minutes = Number(r[6] === "NULL" ? r[5] : r[6]);
      const moved = routeCode === "TIR-ROA" ? r[3] !== "AL" : r[3] === "AL";
      return [r[2], moved ? minutes + FRANCE_V20_SHIFT : minutes];
    });
}

describe("France line catalog", () => {
  it.each([
    ["fr-outbound", "TIR-ROA"],
    ["fr-return", "ROA-TIR"],
  ])("%s matches the backend route %s stop by stop", (routeId, routeCode) => {
    const website = getStopsForRoute(routeId).map((s) => [s.name, s.offsetMinutesFromDeparture]);
    const backend = franceStops(routeCode);
    expect(backend).toHaveLength(11);
    expect(website).toEqual(backend);
  });

  it("serves its own Albanian stops", () => {
    expect(albaniaStopsFor("FR").map((s) => s.name)).toEqual([
      "Tiranë",
      "Fush-Krujë",
      "Laç",
      "Lezhë",
      "Shkodër",
    ]);
    expect(albaniaStopsFor("IT").map((s) => s.name)).toEqual([
      "Durrës",
      "Tiranë",
      "Lezhë",
      "Shkodër",
    ]);
  });
});

describe("boardingTimeOf", () => {
  const journey = { departureTime: "2026-12-10T17:00:00Z" } as Booking["journey"];

  it("uses the time at the passenger's own stop", () => {
    const booking = {
      journey,
      boardingStop: { departureTime: "2026-12-11T18:40:00Z" },
    } as Booking;
    expect(boardingTimeOf(booking)).toBe("2026-12-11T18:40:00Z");
  });

  it("falls back to the line's first departure", () => {
    expect(boardingTimeOf({ journey, boardingStop: null } as Booking)).toBe(journey.departureTime);
  });
});

// Flyway V18 sets the fares by city: the website shows the same numbers.
describe("fares", () => {
  const sql = readFileSync(resolve(MIGRATIONS, "V18__stop_fares.sql"), "utf8");
  const lowerItalyCities = [...sql.matchAll(/s\.city IN \(([^)]+)\)/g)][0][1]
    .split(",")
    .map((c) => c.trim().replace(/'/g, ""));

  it("Italy costs €60 up to Brescia and €70 beyond, as in the backend", () => {
    for (const d of BOOKABLE_DESTINATIONS.filter((x) => x.country === "IT")) {
      expect([d.name, d.fare]).toEqual([d.name, lowerItalyCities.includes(d.name) ? 60 : 70]);
    }
    expect(lowerItalyCities.at(-1)).toBe("Brescia");
    expect(lowestFare("IT")).toBe(60);
  });

  it("France (with Genève) costs €120", () => {
    expect(sql).toContain("SET fare = 120.00");
    const france = BOOKABLE_DESTINATIONS.filter((x) => x.country === "FR");
    expect(france.map((d) => d.fare)).toEqual(france.map(() => 120));
  });
});
