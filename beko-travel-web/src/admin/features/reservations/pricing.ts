import { cargoLineBetween, cargoPrice, type CargoLine } from "@/lib/cargo";
import type { JourneyDetails, JourneyStopInfo } from "@admin/types/api";

export interface PassengerQuote {
  boarding: JourneyStopInfo | null;
  dropOff: JourneyStopInfo | null;
  /** Fare between the passenger's stops: the higher stop fare abroad, else the journey (full-line) price. */
  fare: number;
  line: CargoLine | null;
  luggageKg: number;
  /** Null when the trip has no Italy/France end (no luggage rate). */
  luggageFee: number | null;
  total: number;
  /** Boarding stop is not before the drop-off stop. */
  invalidStops: boolean;
}

/**
 * The price the backend will charge, for the live preview at the counter (FareCalculator + CargoPricing). The
 * backend's amount is the one that counts.
 */
export function quotePassenger(
  journey: Pick<JourneyDetails, "price" | "route">,
  boardingStopId: string | undefined,
  dropOffStopId: string | undefined,
  extraLuggageKg: string | number | undefined,
): PassengerQuote {
  const stops = journey.route.stops;
  const boarding = stops.find((s) => s.id === boardingStopId) ?? null;
  const dropOff = stops.find((s) => s.id === dropOffStopId) ?? null;
  const fares = [boarding?.fare, dropOff?.fare].filter((f): f is number => f != null);
  const fare = fares.length > 0 ? Math.max(...fares) : journey.price;
  const first = boarding ?? stops[0];
  const last = dropOff ?? stops[stops.length - 1];
  const line = cargoLineBetween(first?.country, last?.country);
  const kg = Number(String(extraLuggageKg ?? "").replace(",", ".")) || 0;
  const luggageFee = cargoPrice(line, kg);
  return {
    boarding,
    dropOff,
    fare,
    line,
    luggageKg: kg,
    luggageFee,
    total: fare + (luggageFee ?? 0),
    invalidStops: !!boarding && !!dropOff && boarding.sequenceNumber >= dropOff.sequenceNumber,
  };
}
