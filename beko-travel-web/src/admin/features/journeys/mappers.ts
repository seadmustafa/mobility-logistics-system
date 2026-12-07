import type { JourneySummary } from "@admin/types/api";
import { durationParts } from "@admin/utils/format";

/** View model for a journey card: what the UI needs, decoupled from the API payload shape. */
export interface JourneyCardModel {
  id: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: { hours: number; minutes: number };
  availableSeats: number;
  price: number;
  currency: string;
  status: JourneySummary["status"];
  busType: JourneySummary["busType"];
}

export function toJourneyCard(j: JourneySummary): JourneyCardModel {
  return {
    id: j.id,
    origin: j.origin,
    destination: j.destination,
    departureTime: j.departureTime,
    arrivalTime: j.arrivalTime,
    duration: durationParts(j.departureTime, j.arrivalTime),
    availableSeats: j.availableSeats,
    price: j.price,
    currency: j.currency,
    status: j.status,
    busType: j.busType,
  };
}

export type DepartureWindow = "any" | "morning" | "afternoon" | "evening" | "night";

/** Local-time departure window: a display filter over the current results page. */
export function inDepartureWindow(iso: string, window: DepartureWindow): boolean {
  if (window === "any") return true;
  const hour = new Date(iso).getHours();
  switch (window) {
    case "morning":
      return hour >= 5 && hour < 12;
    case "afternoon":
      return hour >= 12 && hour < 17;
    case "evening":
      return hour >= 17 && hour < 22;
    case "night":
      return hour >= 22 || hour < 5;
  }
}
