/**
 * Suitcases, parcels and cargo — and extra luggage on a ticket — are priced by the kilo at the rate of the line.
 * Keep in step with `app.pricing.cargo-rate-per-kg` in the backend's application.yml (a test checks it); the
 * backend's price is the one that counts.
 */
export type CargoLine = "IT" | "FR";

export const CARGO_RATE_PER_KG: Record<CargoLine, number> = {
  IT: 1.5,
  FR: 2,
};

export const CARGO_CURRENCY = "EUR";

/** IT for Italy; FR for France and Switzerland (Genève is on the France line); null for Albania. */
export function cargoLineOf(country: string | null | undefined): CargoLine | null {
  switch ((country ?? "").trim().toUpperCase()) {
    case "IT":
      return "IT";
    case "FR":
    case "CH":
      return "FR";
    default:
      return null;
  }
}

/** The foreign line of a trip: whichever end is abroad (the first one given wins). */
export function cargoLineBetween(a: string | null | undefined, b: string | null | undefined) {
  return cargoLineOf(a) ?? cargoLineOf(b);
}

/** kg × the line's rate, rounded to cents; 0 without kilos, null when the line carries no cargo. */
export function cargoPrice(line: CargoLine | null, kg: number): number | null {
  if (!Number.isFinite(kg) || kg <= 0) return 0;
  if (!line) return null;
  return Math.round(CARGO_RATE_PER_KG[line] * kg * 100) / 100;
}
