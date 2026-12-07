/**
 * Locale-aware formatting. Components never format dates or money by hand.
 * Times are shown in the business time zone (Albania), like the website and the printed timetables, so the
 * office sees the same departure time as the customer whatever the browser's time zone is.
 */
export const BUSINESS_TIME_ZONE = "Europe/Tirane";

const LOCALE_TAGS: Record<string, string> = { en: "en-GB", sq: "sq-AL", it: "it-IT", fr: "fr-FR" };

function tag(locale: string): string {
  return LOCALE_TAGS[locale] ?? locale;
}

export function formatDate(
  iso: string | null | undefined,
  locale: string,
  timeZone: string = BUSINESS_TIME_ZONE,
): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(tag(locale), { dateStyle: "medium", timeZone }).format(
    new Date(iso),
  );
}

export function formatLongDate(
  iso: string | null | undefined,
  locale: string,
  timeZone: string = BUSINESS_TIME_ZONE,
): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(tag(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(new Date(iso));
}

export function formatTime(
  iso: string | null | undefined,
  locale: string,
  timeZone: string = BUSINESS_TIME_ZONE,
): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(tag(locale), {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

export function formatDateTime(
  iso: string | null | undefined,
  locale: string,
  timeZone: string = BUSINESS_TIME_ZONE,
): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(tag(locale), {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(iso));
}

/** Currency always comes from the API (ISO 4217); never hard-coded. */
export function formatCurrency(
  amount: number | null | undefined,
  currency: string,
  locale: string,
): string {
  if (amount === null || amount === undefined) return "—";
  return new Intl.NumberFormat(tag(locale), { style: "currency", currency }).format(amount);
}

export function formatNumber(value: number, locale: string, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat(tag(locale), { maximumFractionDigits }).format(value);
}

export function formatPercent(value: number, locale: string): string {
  return new Intl.NumberFormat(tag(locale), { style: "percent", maximumFractionDigits: 1 }).format(
    value / 100,
  );
}

/** Duration between two instants as { hours, minutes } for i18n interpolation. */
export function durationParts(fromIso: string, toIso: string): { hours: number; minutes: number } {
  const minutes = Math.max(
    0,
    Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 60000),
  );
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

/** Today's date as YYYY-MM-DD in the browser's local time zone. */
export function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/** Converts a value from <input type="datetime-local"> to an ISO instant (UTC). */
export function localDateTimeToIso(value: string): string {
  return new Date(value).toISOString();
}

/** Converts an ISO instant to the value format of <input type="datetime-local">. */
export function isoToLocalDateTime(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function fullName(person: { firstName: string; lastName: string }): string {
  return `${person.firstName} ${person.lastName}`.trim();
}
