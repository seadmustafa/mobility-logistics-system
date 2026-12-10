import { z } from "zod";

const PHONE = /^\+?[0-9 ()-]{6,30}$/;
const PASSPORT = /^[A-Za-z0-9 -]{4,30}$/;
const KG = /^\d{0,3}([.,]\d)?$/;

const passengerSchema = z.object({
  firstName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  lastName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  email: z.union([z.literal(""), z.email("validation.email").max(255, "validation.tooLong")]),
  phone: z.union([z.literal(""), z.string().trim().regex(PHONE, "validation.phone")]),
  passportNumber: z.union([
    z.literal(""),
    z.string().trim().regex(PASSPORT, "validation.passport"),
  ]),
  boardingStopId: z.string(),
  dropOffStopId: z.string(),
  extraLuggageKg: z.union([z.literal(""), z.string().trim().regex(KG, "validation.kilos")]),
});

export type PassengerValues = z.infer<typeof passengerSchema>;

export const emptyPassenger: PassengerValues = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  passportNumber: "",
  boardingStopId: "",
  dropOffStopId: "",
  extraLuggageKg: "",
};

/**
 * Seat count drives the passenger count: one passenger per selected seat. At the counter (`staff`) the passport
 * and phone are required — they are printed on the ticket — and the stops must be in travel order.
 */
export function passengersSchema(count: number, staff?: { stopOrder: Map<string, number> }) {
  const item = staff
    ? passengerSchema.superRefine((p, ctx) => {
        if (!p.passportNumber.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["passportNumber"],
            message: "validation.required",
          });
        }
        if (!p.phone.trim()) {
          ctx.addIssue({ code: "custom", path: ["phone"], message: "validation.required" });
        }
        const from = staff.stopOrder.get(p.boardingStopId);
        const to = staff.stopOrder.get(p.dropOffStopId);
        if (from !== undefined && to !== undefined && from >= to) {
          ctx.addIssue({
            code: "custom",
            path: ["dropOffStopId"],
            message: "validation.stopOrder",
          });
        }
      })
    : passengerSchema;
  return z.object({
    passengers: z.array(item).length(count, "validation.passengerSeatMismatch"),
  });
}

/** "7,5" → 7.5; empty → undefined. */
export function parseKg(value: string): number | undefined {
  const kg = Number(value.replace(",", "."));
  return value.trim() && Number.isFinite(kg) && kg > 0 ? kg : undefined;
}
