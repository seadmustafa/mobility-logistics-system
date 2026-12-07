import { BEKO } from "@/lib/beko";
import type { Lang } from "@/lib/i18n";
import type { Booking } from "@/lib/booking-types";

export const LOCALES: Record<Lang, string> = { sq: "sq-AL", it: "it-IT", en: "en-GB", de: "de-DE" };
/** Departures and holds are shown in Albania's time, like the printed schedules. */
const TIME_ZONE = "Europe/Tirane";

export function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string, lang: Lang): string {
  return `${formatDate(iso, lang)}, ${formatTime(iso, lang)}`;
}

/** When the coach leaves the passenger's own stop (falls back to the line's first departure). */
export function boardingTimeOf(booking: Booking): string {
  return booking.boardingStop?.departureTime ?? booking.journey.departureTime;
}

export function formatMoney(amount: number, currency: string, lang: Lang): string {
  return new Intl.NumberFormat(LOCALES[lang], { style: "currency", currency }).format(amount);
}

/**
 * Click-to-chat link to the office with a pre-filled confirmation message. The customer sends it from
 * their own WhatsApp, which also proves they own the number they booked with.
 */
export function whatsappConfirmUrl(booking: Booking, t: (k: string) => string, lang: Lang): string {
  const from = booking.boardingStop?.city ?? booking.journey.origin;
  const to = booking.dropOffStop?.city ?? booking.journey.destination;
  const names = booking.passengers.map((p) => `${p.firstName} ${p.lastName}`.trim()).join(", ");
  const lines = [
    t("whatsapp.greeting").replace("{ref}", booking.reservationNumber),
    "",
    `${t("whatsapp.trip")}: ${from} → ${to}`,
    `${t("whatsapp.date")}: ${formatDateTime(boardingTimeOf(booking), lang)}`,
    `${t("whatsapp.passengers")}: ${names}`,
    `${t("whatsapp.name")}: ${booking.contactName}`,
    `${t("whatsapp.phone")}: ${booking.contactPhone}`,
  ];
  return `https://wa.me/${BEKO.phoneRaw}?text=${encodeURIComponent(lines.join("\n"))}`;
}

/** Localized text for an API error code, falling back to the backend's own (localized) message. */
export function bookingErrorText(err: unknown, t: (k: string) => string): string {
  const code = (err as { code?: string })?.code;
  if (code) {
    const key = `bookingErrors.${code}`;
    const text = t(key);
    if (text !== key) return text;
  }
  const message = (err as { message?: string })?.message;
  return message && code && code !== "INTERNAL_ERROR" ? message : t("bookingErrors.generic");
}
