import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { getStopsForRoute, resolveForeignStop, routeTerminals } from "@/lib/booking-data";
import { boardingTimeOf } from "@/lib/booking-format";
import type { Booking } from "@/lib/booking-types";

// The backend's Flyway script that creates the Italy line. The website finds departures and stops by city
// name, so its catalog must list the same cities in the same order (and, as a copy, the same times).
const MIGRATION = resolve(
  __dirname,
  "../../../bus-reservation-backend/src/main/resources/db/migration/V14__durres_ventimiglia_line.sql",
);

/** Rows of one VALUES block: [city, departure minutes or, at the last stop, arrival minutes]. */
function migrationStops(routeCode: string): [string, number][] {
  const sql = readFileSync(MIGRATION, "utf8");
  const blocks = sql.split("INSERT INTO tmp_line_stops").slice(1);
  const block = blocks.find((b) => b.includes(`route_code = '${routeCode}'`));
  if (!block) throw new Error(`No stops for ${routeCode} in ${MIGRATION}`);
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
