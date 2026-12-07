import { useMemo, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n";
import { formatMoney, LOCALES } from "@/lib/booking-format";
import type { Trip } from "@/lib/booking-types";
import { cn } from "@/lib/utils";

const DAY_MS = 86_400_000;

// Dates are "YYYY-MM-DD" days in Albania (a trip's serviceDate). They are handled as UTC midnights so
// adding days never trips over daylight-saving changes.
const toUtc = (day: string) => Date.parse(`${day}T00:00:00Z`);
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function addDays(day: string, n: number): string {
  return fromUtc(toUtc(day) + n * DAY_MS);
}

/** Today in Albania. */
export function todayInAlbania(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Tirane",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** A Monday-to-Sunday week (1 January 2024 was a Monday), for the weekday headers. */
const WEEK = Array.from({ length: 7 }, (_, i) => addDays("2024-01-01", i));

function dayLabel(day: string, lang: Lang, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALES[lang], { timeZone: "UTC", ...opts }).format(
    new Date(toUtc(day)),
  );
}

/** Days of a month, padded with nulls so the first one falls under its weekday (weeks start Monday). */
export function monthGrid(month: string): (string | null)[] {
  const first = toUtc(`${month}-01`);
  const lead = (new Date(first).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let ms = first; fromUtc(ms).startsWith(month); ms += DAY_MS) cells.push(fromUtc(ms));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/**
 * Departure date picker in the style of airline sites: the chosen day with the day before and after,
 * each with its fare, and a month calendar on demand. Only trips with enough free seats count.
 */
export function TripDatePicker({
  trips,
  passengerCount,
  selectedDate,
  onSelectDate,
}: {
  trips: Trip[];
  passengerCount: number;
  selectedDate: string;
  onSelectDate: (day: string) => void;
}) {
  const { t, lang } = useI18n();
  const today = todayInAlbania();
  const [showMonth, setShowMonth] = useState(false);
  const [viewMonth, setViewMonth] = useState(selectedDate.slice(0, 7) || today.slice(0, 7));

  /** Lowest fare per day among departures that still have room for the group. */
  const fareByDay = useMemo(() => {
    const map = new Map<string, Trip>();
    for (const tr of trips) {
      if (tr.capacityRemaining < passengerCount) continue;
      const best = map.get(tr.serviceDate);
      if (!best || tr.price < best.price) map.set(tr.serviceDate, tr);
    }
    return map;
  }, [trips, passengerCount]);

  const money = (tr: Trip) =>
    formatMoney(tr.price, tr.currency, lang).replace(/[.,]00(?=\D*$)/, "");

  function lowestInMonth(month: string): Trip | undefined {
    let best: Trip | undefined;
    for (const [day, tr] of fareByDay) {
      if (day.startsWith(month) && (!best || tr.price < best.price)) best = tr;
    }
    return best;
  }

  function pick(day: string) {
    onSelectDate(day);
    setViewMonth(day.slice(0, 7));
    setShowMonth(false);
  }

  const strip = [addDays(selectedDate, -1), selectedDate, addDays(selectedDate, 1)];

  return (
    <div className="grid gap-3">
      {/* Day before · chosen day · day after */}
      <div
        className="grid grid-cols-3 overflow-hidden rounded-xl border border-border"
        role="tablist"
      >
        {strip.map((day, i) => {
          const trip = fareByDay.get(day);
          const past = day < today;
          const active = i === 1;
          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={past}
              onClick={() => pick(day)}
              className={cn(
                "flex flex-col items-center gap-0.5 px-2 py-3 text-center transition disabled:cursor-not-allowed disabled:opacity-35",
                active
                  ? "bg-[var(--cyan)]/15 shadow-[inset_0_-3px_0_var(--cyan)]"
                  : "bg-accent/40 hover:bg-accent",
                i > 0 && "border-l border-border",
              )}
            >
              <span className={cn("text-sm font-semibold", active && "text-foreground")}>
                {dayLabel(day, lang, { weekday: "short", day: "numeric", month: "short" })}
              </span>
              <span
                className={cn(
                  "text-xs",
                  trip ? "font-semibold text-[var(--amber)]" : "text-muted-foreground",
                )}
              >
                {trip ? money(trip) : t("wizard.date.none")}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => setShowMonth((v) => !v)}
        aria-expanded={showMonth}
        className="flex items-center gap-3 rounded-xl border border-[var(--amber)]/60 bg-[var(--amber)]/5 px-3 py-2 text-left text-sm font-medium transition hover:bg-[var(--amber)]/10"
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--amber)] text-[oklch(0.18_0.03_30)]">
          <CalendarDays className="h-4 w-4" />
        </span>
        <span className="flex-1">{t("wizard.date.monthly")}</span>
        <ChevronDown className={cn("h-4 w-4 transition", showMonth && "rotate-180")} />
      </button>

      {showMonth && (
        <div className="overflow-hidden rounded-xl border border-border">
          {/* Previous / current / next month, each with its lowest fare */}
          <div className="grid grid-cols-[auto_1fr_1fr_1fr_auto] items-stretch border-b border-border">
            <button
              type="button"
              onClick={() => setViewMonth((m) => shiftMonth(m, -1))}
              disabled={viewMonth <= today.slice(0, 7)}
              className="px-2 hover:bg-accent disabled:opacity-30"
              aria-label={t("wizard.date.prevMonth")}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {[-1, 0, 1].map((n) => {
              const month = shiftMonth(viewMonth, n);
              const best = lowestInMonth(month);
              const past = month < today.slice(0, 7);
              return (
                <button
                  key={month}
                  type="button"
                  disabled={past}
                  onClick={() => setViewMonth(month)}
                  className={cn(
                    "flex flex-col items-center px-1 py-2 text-xs transition disabled:opacity-35",
                    n === 0 ? "bg-[var(--cyan)]/15 font-semibold" : "hover:bg-accent",
                  )}
                >
                  <span className="capitalize">
                    {dayLabel(`${month}-01`, lang, { month: "long", year: "numeric" })}
                  </span>
                  <span className={best ? "text-[var(--amber)]" : "text-muted-foreground"}>
                    {best ? money(best) : t("wizard.date.none")}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setViewMonth((m) => shiftMonth(m, 1))}
              className="px-2 hover:bg-accent"
              aria-label={t("wizard.date.nextMonth")}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-px bg-border/40 p-px text-center" role="grid">
            {WEEK.map((day) => (
              <div
                key={day}
                className="bg-background/80 py-1.5 text-[11px] uppercase text-muted-foreground"
              >
                {dayLabel(day, lang, { weekday: "short" })}
              </div>
            ))}
            {monthGrid(viewMonth).map((day, i) => {
              if (!day) return <div key={`pad-${i}`} className="bg-background/80" />;
              const trip = fareByDay.get(day);
              const selectable = !!trip && day >= today;
              const active = day === selectedDate;
              return (
                <button
                  key={day}
                  type="button"
                  disabled={!selectable}
                  onClick={() => pick(day)}
                  aria-pressed={active}
                  aria-label={dayLabel(day, lang, { dateStyle: "full" })}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 bg-background/80 px-0.5 py-1.5 transition disabled:cursor-default",
                    selectable && "hover:bg-accent",
                    active && "bg-[var(--cyan)] text-[oklch(0.14_0.03_260)] hover:bg-[var(--cyan)]",
                  )}
                >
                  <span
                    className={cn(
                      "text-sm",
                      !selectable && "text-muted-foreground/50",
                      active && "font-bold",
                    )}
                  >
                    {Number(day.slice(8))}
                  </span>
                  {trip && day >= today && (
                    <span
                      className={cn(
                        "text-[10px] font-semibold",
                        active ? "text-[oklch(0.14_0.03_260)]" : "text-[var(--amber)]",
                      )}
                    >
                      {money(trip)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
