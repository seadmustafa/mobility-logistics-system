import { z } from "zod";

const PHONE = /^\+?[0-9 ()-]{6,30}$/;

const passengerSchema = z.object({
  firstName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  lastName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  email: z.union([z.literal(""), z.email("validation.email").max(255, "validation.tooLong")]),
  phone: z.union([z.literal(""), z.string().trim().regex(PHONE, "validation.phone")]),
});

export type PassengerValues = z.infer<typeof passengerSchema>;

/** Seat count drives the passenger count: one passenger per selected seat. */
export function passengersSchema(count: number) {
  return z.object({
    passengers: z.array(passengerSchema).length(count, "validation.passengerSeatMismatch"),
  });
}
