import { ArrowLeft, ArrowRight, Check, Pencil } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { routeLabelLang } from "@/lib/booking-data";
import type { Route, Stop, Trip } from "@/lib/booking-types";
import type { PassengerDraft } from "@/lib/booking-types";
import { formatDateTime, formatMoney } from "@/lib/booking-format";
import { GlassCard } from "@/components/beko/primitives";

export function ReviewStep({
  route,
  trip,
  originStop,
  destinationStop,
  passengers,
  contactEmail,
  contactPhone,
  notes,
  onEditStep,
  onBack,
  onSubmit,
  submitting,
  error,
}: {
  route: Route;
  trip: Trip;
  originStop: Stop;
  destinationStop: Stop;
  passengers: PassengerDraft[];
  contactEmail: string;
  contactPhone: string;
  notes: string;
  onEditStep: (step: 0 | 1) => void;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
  error?: string;
}) {
  const { t, lang } = useI18n();

  return (
    <div className="grid gap-5">
      <GlassCard hover={false}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">{t("wizard.review.tripLabel")}</h3>
          <EditLink onClick={() => onEditStep(0)} t={t} />
        </div>
        <div className="text-sm">
          <div className="font-semibold text-[var(--cyan)]">
            {route.label[routeLabelLang(lang)]}
          </div>
          <div className="mt-1 text-muted-foreground">
            {formatDateTime(trip.boardingTime, lang)}
            {trip.dropOffTime && (
              <>
                {" → "}
                {formatDateTime(trip.dropOffTime, lang)}
              </>
            )}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-sm">
          <span className="font-medium">{originStop.name}</span>
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-medium">{destinationStop.name}</span>
        </div>
      </GlassCard>

      <GlassCard hover={false}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">{t("wizard.review.passengersLabel")}</h3>
          <EditLink onClick={() => onEditStep(1)} t={t} />
        </div>
        <ul className="grid gap-1.5 text-sm">
          {passengers.map((p, i) => (
            <li key={i} className="flex items-center justify-between">
              <span>{p.fullName}</span>
              {p.isMinor && (
                <span className="text-xs text-muted-foreground">
                  {t("wizard.passengers.minor")}
                </span>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-border pt-3">
          <h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("wizard.review.contactLabel")}
          </h4>
          <div className="text-sm">{contactPhone}</div>
          {contactEmail && <div className="text-sm text-muted-foreground">{contactEmail}</div>}
          {notes && <div className="mt-2 text-sm text-muted-foreground">{notes}</div>}
        </div>
      </GlassCard>

      <GlassCard hover={false} className="flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">{t("wizard.review.total")}</div>
          <div className="text-xs text-muted-foreground">
            {passengers.length} × {formatMoney(trip.price, trip.currency, lang)} ·{" "}
            {t("wizard.review.payOnBoard")}
          </div>
        </div>
        <div className="text-xl font-bold text-[var(--cyan)]">
          {formatMoney(trip.price * passengers.length, trip.currency, lang)}
        </div>
      </GlassCard>

      <p className="text-center text-xs text-muted-foreground">{t("wizard.review.disclaimer")}</p>

      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="flex justify-between">
        <button
          onClick={onBack}
          type="button"
          disabled={submitting}
          className="glass inline-flex items-center gap-1 rounded-xl px-4 py-2 disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" /> {t("book.back")}
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={onSubmit}
          className="glow-amber inline-flex items-center gap-1 rounded-xl bg-[var(--amber)] px-5 py-2 font-bold text-[oklch(0.18_0.03_30)] transition disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? t("wizard.review.submitting") : t("wizard.review.submit")}{" "}
          <Check className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function EditLink({ onClick, t }: { onClick: () => void; t: (k: string) => string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 text-xs text-[var(--cyan)] hover:underline"
    >
      <Pencil className="h-3 w-3" /> {t("wizard.review.edit")}
    </button>
  );
}
