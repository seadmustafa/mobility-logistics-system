import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, MessageCircle, Send } from "lucide-react";
import { GlassCard } from "@/components/beko/primitives";
import { BEKO } from "@/lib/beko";
import { ALBANIA_STOPS, BOOKABLE_DESTINATIONS } from "@/lib/booking-data";
import { bookingErrorText } from "@/lib/booking-format";
import { CARGO_CURRENCY, CARGO_RATE_PER_KG, cargoLineOf, cargoPrice } from "@/lib/cargo";
import { useI18n, type Lang } from "@/lib/i18n";
import { requestShipment, type ShipmentRequestResult } from "@/lib/shipping-api";

const PHONE = /^(\+|00)[1-9][0-9 ()./-]{6,24}$/;
const PASSPORT = /^[A-Za-z0-9 -]{4,30}$/;
const KG = /^\d{1,4}([.,]\d)?$/;

const inputClass =
  "mt-1.5 w-full rounded-xl border border-border bg-background/40 px-4 py-3 outline-none focus:border-[var(--cyan)]";

/**
 * "€1.50" in English, "1,50 €" elsewhere. Written by hand rather than with Intl so the server-rendered page
 * and the browser print the same text (Intl's Albanian data differs between Node and browsers).
 */
export function money(amount: number, lang: Lang) {
  const value = amount.toFixed(2);
  return lang === "en"
    ? `€${value}`
    : `${value.replace(".", ",")} ${CARGO_CURRENCY === "EUR" ? "€" : CARGO_CURRENCY}`;
}

export function fill(text: string, values: Record<string, string>) {
  return Object.entries(values).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), text);
}

interface FormState {
  firstName: string;
  lastName: string;
  passportNumber: string;
  phone: string;
  weightKg: string;
  description: string;
  direction: "OUT" | "IN";
  albaniaCity: string;
  abroadCity: string;
}

const EMPTY: FormState = {
  firstName: "",
  lastName: "",
  passportNumber: "",
  phone: "",
  weightKg: "",
  description: "",
  direction: "OUT",
  albaniaCity: "Shkodër",
  abroadCity: "",
};

/** Name, passport, phone, kilos, description and destination → live price → request to the office. */
export function ShippingCalculator() {
  const { t, lang } = useI18n();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [touched, setTouched] = useState(false);
  const mutation = useMutation({ mutationFn: requestShipment });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const abroad = BOOKABLE_DESTINATIONS.find((d) => d.name === form.abroadCity);
  const line = abroad ? cargoLineOf(abroad.country) : null;
  const kg = KG.test(form.weightKg.trim()) ? Number(form.weightKg.replace(",", ".")) : 0;
  const amount = line && kg > 0 ? cargoPrice(line, kg) : null;

  const errors = {
    phone: !PHONE.test(form.phone.trim()) ? t("shipping.invalidPhone") : undefined,
    passportNumber:
      form.passportNumber.trim() && !PASSPORT.test(form.passportNumber.trim())
        ? t("shipping.invalidPassport")
        : undefined,
    weightKg: kg <= 0 ? t("shipping.invalidKg") : undefined,
  };
  const valid =
    !!form.firstName.trim() &&
    !!form.lastName.trim() &&
    !!form.description.trim() &&
    !!abroad &&
    !errors.phone &&
    !errors.passportNumber &&
    !errors.weightKg;

  const submit = () => {
    setTouched(true);
    if (!valid || !abroad) return;
    const albania = { city: form.albaniaCity, country: "AL" };
    const foreign = { city: abroad.name, country: abroad.country };
    const [from, to] = form.direction === "OUT" ? [albania, foreign] : [foreign, albania];
    mutation.mutate({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      passportNumber: form.passportNumber.trim() || undefined,
      phone: form.phone.trim(),
      description: form.description.trim(),
      weightKg: kg,
      originCity: from.city,
      originCountry: from.country,
      destinationCity: to.city,
      destinationCountry: to.country,
    });
  };

  if (mutation.data) {
    return (
      <ShippingDone result={mutation.data} onAgain={() => (mutation.reset(), setForm(EMPTY))} />
    );
  }

  const field = (
    key: "firstName" | "lastName" | "passportNumber" | "phone" | "weightKg",
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => {
    const error = touched ? (errors as Record<string, string | undefined>)[key] : undefined;
    return (
      <label className="block">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
        <input
          value={form[key]}
          onChange={(e) => set(key, e.target.value)}
          aria-invalid={error ? true : undefined}
          className={inputClass}
          {...props}
        />
        {error && <span className="mt-1 block text-xs text-destructive">{error}</span>}
      </label>
    );
  };

  return (
    <GlassCard hover={false}>
      <h2 className="text-2xl font-bold">{t("shipping.calcTitle")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("shipping.calcSub")}</p>
      <form
        className="mt-6 grid gap-4 sm:grid-cols-2"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {field("firstName", t("shipping.firstName"), {
          required: true,
          autoComplete: "given-name",
        })}
        {field("lastName", t("shipping.lastName"), { required: true, autoComplete: "family-name" })}
        {field("passportNumber", t("shipping.passport"), { autoComplete: "off" })}
        {field("phone", t("shipping.phone"), {
          required: true,
          type: "tel",
          inputMode: "tel",
          autoComplete: "tel",
          placeholder: "+355 69 123 4567",
        })}
        <label className="block">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("shipping.direction")}
          </span>
          <select
            value={form.direction}
            onChange={(e) => set("direction", e.target.value as "OUT" | "IN")}
            className={inputClass}
          >
            <option value="OUT">{t("shipping.directionOut")}</option>
            <option value="IN">{t("shipping.directionIn")}</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("shipping.albaniaCity")}
          </span>
          <select
            value={form.albaniaCity}
            onChange={(e) => set("albaniaCity", e.target.value)}
            className={inputClass}
          >
            {ALBANIA_STOPS.map((s) => (
              <option key={s.code} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            {form.direction === "OUT" ? t("shipping.destination") : t("shipping.origin")}
          </span>
          <select
            required
            value={form.abroadCity}
            onChange={(e) => set("abroadCity", e.target.value)}
            aria-invalid={touched && !abroad ? true : undefined}
            className={inputClass}
          >
            <option value="">{t("shipping.choose")}</option>
            {(["IT", "FR"] as const).map((country) => (
              <optgroup
                key={country}
                label={t(country === "IT" ? "shipping.groupIT" : "shipping.groupFR")}
              >
                {BOOKABLE_DESTINATIONS.filter((d) => d.country === country).map((d) => (
                  <option key={d.code} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {field("weightKg", t("shipping.kg"), {
          required: true,
          inputMode: "decimal",
          placeholder: "0",
        })}
        <label className="block sm:col-span-2">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("shipping.description")}
          </span>
          <textarea
            required
            rows={2}
            maxLength={500}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder={t("shipping.descriptionPlaceholder")}
            aria-invalid={touched && !form.description.trim() ? true : undefined}
            className={inputClass}
          />
        </label>

        <div
          className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--cyan)]/30 bg-[var(--cyan)]/10 px-5 py-4"
          aria-live="polite"
          data-testid="shipping-estimate"
        >
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {t("shipping.estimate")}
            </p>
            <p className="text-3xl font-bold">{amount == null ? "—" : money(amount, lang)}</p>
            {amount != null && line && (
              <p className="text-xs text-muted-foreground">
                {fill(t("shipping.estimateNote"), {
                  kg: String(kg).replace(".", lang === "en" ? "." : ","),
                  rate: money(CARGO_RATE_PER_KG[line], lang),
                })}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--cyan)] px-5 py-3 font-semibold text-[oklch(0.14_0.03_260)] transition disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {mutation.isPending ? t("shipping.sending") : t("shipping.submit")}
          </button>
        </div>
        {mutation.isError && (
          <div
            role="alert"
            className="sm:col-span-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {bookingErrorText(mutation.error, t)}
          </div>
        )}
      </form>
    </GlassCard>
  );
}

function ShippingDone({ result, onAgain }: { result: ShipmentRequestResult; onAgain: () => void }) {
  const { t, lang } = useI18n();
  const wa = `${BEKO.whatsapp}?text=${encodeURIComponent(
    `${fill(t("shipping.waGreeting"), { ref: result.shipmentNumber })}\n${result.weightKg} kg · ${money(result.amount, lang)}`,
  )}`;
  return (
    <GlassCard hover={false} className="text-center">
      <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--cyan)]" aria-hidden="true" />
      <h2 className="mt-4 text-2xl font-bold">{t("shipping.doneTitle")}</h2>
      <p className="mt-2 text-muted-foreground">
        {fill(t("shipping.doneText"), { ref: result.shipmentNumber })}
      </p>
      <p className="mt-4 font-mono text-lg font-semibold">{result.shipmentNumber}</p>
      <p className="mt-1 text-3xl font-bold">{money(result.amount, lang)}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-semibold text-[#0b1424]"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {t("shipping.doneWhatsapp")}
        </a>
        <button
          type="button"
          onClick={onAgain}
          className="rounded-xl border border-border px-5 py-3 font-semibold hover:bg-accent"
        >
          {t("shipping.another")}
        </button>
      </div>
    </GlassCard>
  );
}
