import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@admin/constants/queryKeys";
import { checkInService } from "@admin/services/checkin/checkInService";
import { reservationService } from "@admin/services/reservations/reservationService";
import type { CheckInRequest } from "@admin/types/api";

export type LookupKind = "ticket" | "reservation" | "qr";

/** The signed payload inside a scanned check-in link (…/admin/check-in?qr=…), else the text itself. */
export function qrFromLink(raw: string): string {
  const text = raw.trim();
  if (!/^(https?:\/\/|\/)/i.test(text) || !text.includes("qr=")) return text;
  try {
    return new URL(text, "http://localhost").searchParams.get("qr")?.trim() || text;
  } catch {
    return text;
  }
}

/** Classifies what the operator typed or scanned. */
export function classifyInput(raw: string): { kind: LookupKind; value: string } {
  const value = qrFromLink(raw);
  if (/^RES-/i.test(value)) return { kind: "reservation", value: value.toUpperCase() };
  // QR payload = "<ticketNumber>.<signature>"
  if (/^TKT-[^.]+\..+$/i.test(value)) return { kind: "qr", value };
  return { kind: "ticket", value: value.toUpperCase() };
}

/** Resolves a reservation number / ticket number / QR payload to the check-in status of its ticket. */
export async function lookupCheckIn(raw: string) {
  const { kind, value } = classifyInput(raw);
  let ticketNumber = value;
  if (kind === "qr") {
    ticketNumber = value.slice(0, value.lastIndexOf(".")).toUpperCase();
  } else if (kind === "reservation") {
    const page = await reservationService.list({ reservationNumber: value, size: 1 });
    const reservation = page.items[0];
    if (!reservation) throw Object.assign(new Error("not found"), { notFound: true });
    ticketNumber = (await reservationService.ticket(reservation.id)).ticketNumber;
  }
  const status = await checkInService.status(ticketNumber);
  return {
    status,
    request: (kind === "qr" ? { qrPayload: value } : { ticketNumber }) as CheckInRequest,
  };
}

export function useLookupCheckIn() {
  return useMutation({ mutationFn: lookupCheckIn });
}

export function useCheckIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CheckInRequest) => checkInService.checkIn(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.reservations.all });
    },
  });
}
