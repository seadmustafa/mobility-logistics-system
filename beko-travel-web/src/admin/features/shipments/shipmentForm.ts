import { z } from "zod";
import { ALBANIA_STOPS, BOOKABLE_DESTINATIONS } from "@/lib/booking-data";
import { cargoLineOf, cargoPrice } from "@/lib/cargo";
import type { Shipment, ShipmentRequest } from "@admin/types/api";

const PHONE = /^\+?[0-9 ()-]{6,30}$/;
const PASSPORT = /^[A-Za-z0-9 -]{4,30}$/;

export const shipmentSchema = z.object({
  senderFirstName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  senderLastName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  senderPassport: z.union([
    z.literal(""),
    z.string().trim().regex(PASSPORT, "validation.passport"),
  ]),
  senderPhone: z.string().trim().regex(PHONE, "validation.phone"),
  receiverName: z.string().trim().max(200, "validation.tooLong"),
  receiverPhone: z.union([z.literal(""), z.string().trim().regex(PHONE, "validation.phone")]),
  description: z.string().trim().min(1, "validation.required").max(500, "validation.tooLong"),
  weightKg: z
    .string()
    .trim()
    .regex(/^\d{1,4}([.,]\d)?$/, "validation.kilos")
    .refine((v) => Number(v.replace(",", ".")) > 0, "validation.kilos"),
  direction: z.enum(["OUT", "IN"]),
  albaniaCity: z.string().min(1, "validation.required"),
  abroadCity: z.string().min(1, "validation.required"),
  notes: z.string().trim().max(500, "validation.tooLong"),
});

export type ShipmentFormValues = z.infer<typeof shipmentSchema>;

/** Albanian cities and the stops abroad (name → country), from the website's stop catalog. */
export const ALBANIA_CITIES = ALBANIA_STOPS.map((s) => s.name);
export const ABROAD_PLACES = BOOKABLE_DESTINATIONS.map((d) => ({
  name: d.name,
  country: d.country,
}));

export function abroadCountry(city: string): string {
  return ABROAD_PLACES.find((p) => p.name === city)?.country ?? "IT";
}

export const emptyShipment: ShipmentFormValues = {
  senderFirstName: "",
  senderLastName: "",
  senderPassport: "",
  senderPhone: "",
  receiverName: "",
  receiverPhone: "",
  description: "",
  weightKg: "",
  direction: "OUT",
  albaniaCity: "Shkodër",
  abroadCity: "",
  notes: "",
};

export function toFormValues(s: Shipment): ShipmentFormValues {
  const albaniaIsOrigin = ALBANIA_CITIES.includes(s.originCity);
  return {
    senderFirstName: s.senderFirstName,
    senderLastName: s.senderLastName,
    senderPassport: s.senderPassport ?? "",
    senderPhone: s.senderPhone,
    receiverName: s.receiverName ?? "",
    receiverPhone: s.receiverPhone ?? "",
    description: s.description,
    weightKg: String(s.weightKg),
    direction: albaniaIsOrigin ? "OUT" : "IN",
    albaniaCity: albaniaIsOrigin ? s.originCity : s.destinationCity,
    abroadCity: albaniaIsOrigin ? s.destinationCity : s.originCity,
    notes: s.notes ?? "",
  };
}

export function toRequest(v: ShipmentFormValues, journeyId?: string): ShipmentRequest {
  const abroad = { city: v.abroadCity, country: abroadCountry(v.abroadCity) };
  const albania = { city: v.albaniaCity, country: "AL" };
  const [from, to] = v.direction === "OUT" ? [albania, abroad] : [abroad, albania];
  return {
    senderFirstName: v.senderFirstName.trim(),
    senderLastName: v.senderLastName.trim(),
    senderPassport: v.senderPassport.trim() || undefined,
    senderPhone: v.senderPhone.trim(),
    receiverName: v.receiverName.trim() || undefined,
    receiverPhone: v.receiverPhone.trim() || undefined,
    description: v.description.trim(),
    weightKg: Number(v.weightKg.replace(",", ".")),
    originCity: from.city,
    originCountry: from.country,
    destinationCity: to.city,
    destinationCountry: to.country,
    journeyId,
    notes: v.notes.trim() || undefined,
  };
}

/** Live price for the form: kg × the line's rate. */
export function quoteShipment(abroadCity: string, weightKg: string) {
  const line = abroadCity ? cargoLineOf(abroadCountry(abroadCity)) : null;
  const kg = Number(String(weightKg).replace(",", ".")) || 0;
  return { line, kg, amount: line ? cargoPrice(line, kg) : null };
}
