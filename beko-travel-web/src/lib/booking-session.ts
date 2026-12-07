// Remembers the last booking in this tab so "Check my status" can prefill the form without putting the
// phone number in the URL. Storage can be unavailable (private mode): then the visitor types it.

const KEY = "beko-last-booking";

export function rememberBooking(reservationNumber: string, phone: string): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ reservationNumber, phone }));
  } catch {
    // ignore
  }
}

export function recallBooking(): { reservationNumber: string; phone: string } | undefined {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as { reservationNumber: string; phone: string }) : undefined;
  } catch {
    return undefined;
  }
}
