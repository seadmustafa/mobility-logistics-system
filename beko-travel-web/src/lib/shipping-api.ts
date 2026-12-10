import { apiRequest } from "@/lib/api/http";

export interface ShipmentRequestInput {
  firstName: string;
  lastName: string;
  passportNumber?: string;
  phone: string;
  description: string;
  weightKg: number;
  originCity: string;
  originCountry: string;
  destinationCity: string;
  destinationCountry: string;
}

export interface ShipmentRequestResult {
  shipmentNumber: string;
  status: "REQUESTED";
  lineCountry: "IT" | "FR";
  weightKg: number;
  ratePerKg: number;
  amount: number;
  currency: string;
}

/** Website shipment calculator → a REQUESTED shipment the office confirms (rate limited per IP). */
export function requestShipment(input: ShipmentRequestInput) {
  return apiRequest<ShipmentRequestResult>("/public/shipments", { method: "POST", body: input });
}
