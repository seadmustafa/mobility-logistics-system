import { ArrowRight, MapPin } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatDate, formatMoney, formatTime } from "@/lib/booking-format";
import type { BookableDestination } from "@/lib/booking-data";
import type { Direction, Stop, Trip } from "@/lib/booking-types";
import { GlassCard, Reveal } from "@/components/beko/primitives";
import { DestinationPicker } from "./DestinationPicker";
import { cn } from "@/lib/utils";

export function TripDetailsStep({
  direction,
  destination,
  destinations,
  onChooseDestination,
  trips,
  tripsLoading,
  tripsError,
  passengerCount,
  tripId,
  onTripIdChange,
  albaniaStops,
  albaniaCode,
  albaniaLocked,
  onAlbaniaChange,
  onNext,
}: {
  direction: Direction;
  destination?: BookableDestination;
  destinations: BookableDestination[];
  onChooseDestination: (dest: BookableDestination) => void;
  trips: Trip[];
  tripsLoading: boolean;
  tripsError: boolean;
  passengerCount: number;
  tripId: string;
  onTripIdChange: (id: string) => void;
  albaniaStops: Stop[];
  albaniaCode: string;
  albaniaLocked: boolean;
  onAlbaniaChange: (code: string) => void;
  onNext: () => void;
}) {
  const { t, lang } = useI18n();
  const cityLabel =
    direction === "OUTBOUND"
      ? t("wizard.trip.destinationLabel")
      : t("wizard.trip.departureCityLabel");
  const albaniaLabel =
    direction === "OUTBOUND" ? t("wizard.trip.originLabel") : t("wizard.trip.destinationStopLabel");
  const lockedAlbaniaStop = albaniaStops.find((s) => s.code === albaniaCode);

  function availability(trip: Trip): { key: "full" | "limited" | "ok"; label: string } {
    if (trip.capacityRemaining <= 0 || trip.capacityRemaining < passengerCount)
      return { key: "full", label: t("wizard.trip.full") };
    if (trip.capacityRemaining <= 12) return { key: "limited", label: t("wizard.trip.limited") };
    return { key: "ok", label: `${trip.capacityRemaining} ${t("wizard.trip.seatsLeft")}` };
  }

  if (!destination) {
    return (
      <GlassCard hover={false}>
        <h3 className="mb-4 text-center text-sm font-semibold">
          {t("wizard.trip.chooseDestination")}
        </h3>
        <DestinationPicker
          destinations={destinations}
          mode="select"
          onSelect={onChooseDestination}
        />
      </GlassCard>
    );
  }

  return (
    <div className="grid gap-5">
      <Reveal>
        <GlassCard hover={false}>
          <div className="flex items-center gap-2 text-lg font-bold">
            <MapPin className="h-5 w-5 text-[var(--cyan)]" />
            {cityLabel}: {destination.name}
          </div>
          {albaniaLocked && lockedAlbaniaStop && (
            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 text-[var(--cyan)]" />
              {albaniaLabel}: {lockedAlbaniaStop.name}
            </div>
          )}
        </GlassCard>
      </Reveal>

      <GlassCard hover={false}>
        <h3 className="mb-3 text-sm font-semibold">{t("wizard.trip.dateLabel")}</h3>
        {tripsLoading ? (
          <p className="text-sm text-muted-foreground">{t("wizard.trip.loading")}</p>
        ) : tripsError ? (
          <p className="text-sm text-destructive">{t("wizard.trip.loadError")}</p>
        ) : trips.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("wizard.trip.noDates")}</p>
        ) : (
          <div className="grid gap-2">
            {trips.map((tr) => {
              const a = availability(tr);
              const active = tr.id === tripId;
              return (
                <button
                  key={tr.id}
                  type="button"
                  disabled={a.key === "full"}
                  onClick={() => onTripIdChange(tr.id)}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40",
                    active
                      ? "border-[var(--cyan)] bg-accent"
                      : "border-border hover:border-[var(--cyan)]/50",
                  )}
                >
                  <span className="text-left">
                    <span className="block font-medium">{formatDate(tr.boardingTime, lang)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {t("wizard.trip.departsAt")} {formatTime(tr.boardingTime, lang)}
                      {tr.dropOffTime && (
                        <>
                          {" · "}
                          {t("wizard.trip.arrivesAt")} {formatDate(tr.dropOffTime, lang)},{" "}
                          {formatTime(tr.dropOffTime, lang)}
                        </>
                      )}
                      {" · "}
                      {formatMoney(tr.price, tr.currency, lang)} {t("wizard.trip.perSeat")}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      a.key === "full" && "text-destructive",
                      a.key === "limited" && "text-[var(--amber)]",
                      a.key === "ok" && "text-[var(--cyan)]",
                    )}
                  >
                    {a.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </GlassCard>

      {!albaniaLocked && (
        <GlassCard hover={false}>
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              {albaniaLabel}
            </span>
            <select
              value={albaniaCode}
              onChange={(e) => onAlbaniaChange(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-background/40 px-4 py-3 outline-none focus:border-[var(--cyan)]"
            >
              <option value="" disabled>
                —
              </option>
              {albaniaStops.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </GlassCard>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!tripId || !albaniaCode}
          onClick={onNext}
          className="inline-flex items-center gap-1 rounded-xl bg-[var(--cyan)] px-5 py-2 font-semibold text-[oklch(0.14_0.03_260)] transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t("book.continue")} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
