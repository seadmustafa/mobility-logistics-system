import { ArrowLeft, ArrowRight, Info, Minus, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { GlassCard } from "@/components/beko/primitives";
import { isInternationalPhone } from "@/lib/booking-api";
import type { PassengerDraft } from "@/lib/booking-types";

export type { PassengerDraft };

/** "First Last": the backend stores first and last name separately. */
function hasFirstAndLastName(fullName: string): boolean {
  return fullName.trim().split(/\s+/).length >= 2;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function PassengerDetailsStep({
  passengers,
  maxPassengers,
  onPassengersChange,
  contactEmail,
  onContactEmailChange,
  contactPhone,
  onContactPhoneChange,
  notes,
  onNotesChange,
  onBack,
  onNext,
}: {
  passengers: PassengerDraft[];
  maxPassengers: number;
  onPassengersChange: (p: PassengerDraft[]) => void;
  contactEmail: string;
  onContactEmailChange: (v: string) => void;
  contactPhone: string;
  onContactPhoneChange: (v: string) => void;
  notes: string;
  onNotesChange: (v: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const { t } = useI18n();

  function updatePassenger(i: number, patch: Partial<PassengerDraft>) {
    onPassengersChange(passengers.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  }

  function addPassenger() {
    onPassengersChange([...passengers, { fullName: "", isMinor: false }]);
  }

  function removePassenger(i: number) {
    if (passengers.length === 1) return;
    onPassengersChange(passengers.filter((_, idx) => idx !== i));
  }

  const emailOk = contactEmail.trim() === "" || EMAIL_RE.test(contactEmail.trim());
  const phoneOk = isInternationalPhone(contactPhone);
  const canContinue =
    passengers.length > 0 &&
    passengers.length <= maxPassengers &&
    passengers.every((p) => hasFirstAndLastName(p.fullName)) &&
    emailOk &&
    phoneOk;

  return (
    <div className="grid gap-5">
      <GlassCard hover={false}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">{t("wizard.passengers.title")}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("wizard.passengers.nameHint")}
            </p>
          </div>
          <button
            type="button"
            onClick={addPassenger}
            disabled={passengers.length >= maxPassengers}
            className="glass inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" /> {t("wizard.passengers.add")}
          </button>
        </div>
        <div className="grid gap-3">
          {passengers.map((p, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-border p-3">
              <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
                <input
                  aria-invalid={p.fullName.trim() !== "" && !hasFirstAndLastName(p.fullName)}
                  aria-label={`${t("wizard.passengers.name")} ${i + 1}`}
                  title={t("wizard.passengers.nameNeedsSurname")}
                  autoComplete={i === 0 ? "name" : "off"}
                  required
                  placeholder={`${t("wizard.passengers.name")} (${i + 1})`}
                  value={p.fullName}
                  onChange={(e) => updatePassenger(i, { fullName: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background/40 px-3 py-2 outline-none focus:border-[var(--cyan)]"
                />
                <label className="flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={p.isMinor}
                    onChange={(e) => updatePassenger(i, { isMinor: e.target.checked })}
                    className="h-4 w-4 rounded border-border accent-[var(--cyan)]"
                  />
                  {t("wizard.passengers.minor")}
                </label>
                <button
                  type="button"
                  disabled={passengers.length === 1}
                  onClick={() => removePassenger(i)}
                  className="rounded-lg p-2 hover:bg-accent disabled:opacity-30"
                  aria-label={t("wizard.passengers.remove")}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {p.isMinor && (
                <div
                  role="note"
                  className="flex gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber)]/10 px-3 py-2 text-xs"
                >
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--amber)]"
                    aria-hidden="true"
                  />
                  <p>
                    <span className="font-semibold text-[var(--amber)]">
                      {t("wizard.passengers.minorNoteTitle")}:
                    </span>{" "}
                    {t("wizard.passengers.minorNote")}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
        {passengers.some((p) => p.fullName.trim() !== "" && !hasFirstAndLastName(p.fullName)) && (
          <p className="mt-2 text-xs text-destructive">{t("wizard.passengers.nameNeedsSurname")}</p>
        )}
        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <Minus className="h-3 w-3" />
          {t("wizard.passengers.count")}: {passengers.length}
        </div>
      </GlassCard>

      <GlassCard hover={false} className="grid gap-4">
        <h3 className="text-sm font-semibold">{t("wizard.passengers.contactTitle")}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              {t("book.emailOptional")}
            </span>
            <input
              type="email"
              autoComplete="email"
              aria-invalid={!emailOk}
              value={contactEmail}
              onChange={(e) => onContactEmailChange(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-background/40 px-4 py-3 outline-none focus:border-[var(--cyan)]"
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              {t("book.phone")}
            </span>
            <input
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+355 69 123 4567"
              aria-invalid={contactPhone.trim() !== "" && !phoneOk}
              aria-describedby="contact-phone-hint"
              value={contactPhone}
              onChange={(e) => onContactPhoneChange(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-background/40 px-4 py-3 outline-none focus:border-[var(--cyan)]"
            />
            <span
              id="contact-phone-hint"
              className={
                contactPhone.trim() !== "" && !phoneOk
                  ? "mt-1 block text-xs text-destructive"
                  : "mt-1 block text-xs text-muted-foreground"
              }
            >
              {contactPhone.trim() !== "" && !phoneOk
                ? t("book.phoneInvalid")
                : t("book.phoneHint")}
            </span>
          </label>
        </div>
        <label className="block">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("wizard.passengers.notesHint")}
          </span>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-border bg-background/40 px-4 py-3 outline-none focus:border-[var(--cyan)]"
          />
        </label>
      </GlassCard>

      <div className="flex justify-between">
        <button
          onClick={onBack}
          type="button"
          className="glass inline-flex items-center gap-1 rounded-xl px-4 py-2"
        >
          <ArrowLeft className="h-4 w-4" /> {t("book.back")}
        </button>
        <button
          type="button"
          disabled={!canContinue}
          onClick={onNext}
          className="inline-flex items-center gap-1 rounded-xl bg-[var(--cyan)] px-5 py-2 font-semibold text-[oklch(0.14_0.03_260)] transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t("book.continue")} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
