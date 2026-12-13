import { useMemo } from "react";
import { useFieldArray, useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Button } from "@admin/components/ui/Button";
import { Input } from "@admin/components/ui/Input";
import { Select } from "@admin/components/ui/Select";
import { useLocale } from "@admin/hooks/useLocale";
import type { JourneyDetails } from "@admin/types/api";
import { passengersSchema, type PassengerValues } from "./passengerSchema";
import { quotePassenger } from "./pricing";

export type { PassengerValues };

interface Props {
  seatNumbers: string[];
  defaultValues: PassengerValues[];
  onSubmit: (passengers: PassengerValues[]) => void;
  onBack: () => void;
  /**
   * At the counter: the passport and phone (printed on the ticket), each passenger's own boarding and drop-off
   * stop, extra luggage by the kilo, and the live price.
   */
  staffJourney?: JourneyDetails;
}

type FormValues = { passengers: PassengerValues[] };

export function PassengerForm({
  seatNumbers,
  defaultValues,
  onSubmit,
  onBack,
  staffJourney,
}: Props) {
  const { t } = useTranslation(["reservations", "common"]);
  const schema = useMemo(
    () =>
      passengersSchema(
        seatNumbers.length,
        staffJourney
          ? {
              stopOrder: new Map(
                staffJourney.route.stops.map((s) => [s.id, s.sequenceNumber] as const),
              ),
            }
          : undefined,
      ),
    [seatNumbers.length, staffJourney],
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { passengers: defaultValues },
  });
  const { fields } = useFieldArray({ control, name: "passengers" });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);
  // Boarding: the stops in the country the line starts from (Albania on outbound lines); drop-off: the stops
  // in the other country (e.g. Durrës → Ventimiglia: Albanian cities, then Italian ones).
  const stops = staffJourney?.route.stops ?? [];
  const startCountry = stops[0]?.country;
  const abroad = stops.filter((s) => s.country !== startCountry);
  const toOption = (s: (typeof stops)[number]) => ({
    value: s.id,
    label: s.stopName === s.city ? s.city : `${s.city} – ${s.stopName}`,
  });
  const boardingOptions = (
    abroad.length ? stops.filter((s) => s.country === startCountry) : stops
  ).map(toOption);
  const dropOffOptions = (abroad.length ? abroad : stops).map(toOption);

  return (
    <form className="stack" onSubmit={handleSubmit((v) => onSubmit(v.passengers))} noValidate>
      {errors.passengers?.root?.message && (
        <div className="alert alert-danger" role="alert">
          {err(errors.passengers.root.message)}
        </div>
      )}
      {fields.map((field, i) => {
        const e = errors.passengers?.[i];
        return (
          <fieldset key={field.id} className="card card-padded passenger-fieldset">
            <legend>{t("passengerLegend", { index: i + 1, seat: seatNumbers[i] })}</legend>
            <div className="grid-2">
              <Input
                id={`p${i}-firstName`}
                label={t("firstName")}
                required
                autoComplete={i === 0 ? "given-name" : "off"}
                error={err(e?.firstName?.message)}
                {...register(`passengers.${i}.firstName`)}
              />
              <Input
                id={`p${i}-lastName`}
                label={t("lastName")}
                required
                autoComplete={i === 0 ? "family-name" : "off"}
                error={err(e?.lastName?.message)}
                {...register(`passengers.${i}.lastName`)}
              />
              {staffJourney && (
                <Input
                  id={`p${i}-passport`}
                  label={t("passportNumber")}
                  required
                  autoComplete="off"
                  className="mono"
                  error={err(e?.passportNumber?.message)}
                  {...register(`passengers.${i}.passportNumber`)}
                />
              )}
              <Input
                id={`p${i}-phone`}
                type="tel"
                label={t("phone")}
                required={!!staffJourney}
                placeholder="+355 69 123 4567"
                autoComplete={i === 0 ? "tel" : "off"}
                error={err(e?.phone?.message)}
                {...register(`passengers.${i}.phone`)}
              />
              {!staffJourney && (
                <Input
                  id={`p${i}-email`}
                  type="email"
                  label={t("email")}
                  autoComplete={i === 0 ? "email" : "off"}
                  error={err(e?.email?.message)}
                  {...register(`passengers.${i}.email`)}
                />
              )}
              {staffJourney && (
                <>
                  <Select
                    id={`p${i}-boarding`}
                    label={t("counter.boardingStop")}
                    options={boardingOptions}
                    error={err(e?.boardingStopId?.message)}
                    {...register(`passengers.${i}.boardingStopId`)}
                  />
                  <Select
                    id={`p${i}-dropOff`}
                    label={t("counter.dropOffStop")}
                    options={dropOffOptions}
                    error={err(e?.dropOffStopId?.message)}
                    {...register(`passengers.${i}.dropOffStopId`)}
                  />
                  <Input
                    id={`p${i}-luggage`}
                    label={t("counter.extraLuggageKg")}
                    inputMode="decimal"
                    placeholder="0"
                    hint={t("counter.luggageHint")}
                    error={err(e?.extraLuggageKg?.message)}
                    {...register(`passengers.${i}.extraLuggageKg`)}
                  />
                  <PassengerPrice control={control} index={i} journey={staffJourney} />
                </>
              )}
            </div>
          </fieldset>
        );
      })}
      {staffJourney && <TotalPrice control={control} journey={staffJourney} />}
      <div className="row-between">
        <Button variant="secondary" onClick={onBack}>
          {t("common:actions.back")}
        </Button>
        <Button type="submit">{t("continueToSummary")}</Button>
      </div>
    </form>
  );
}

function PassengerPrice({
  control,
  index,
  journey,
}: {
  control: Control<FormValues>;
  index: number;
  journey: JourneyDetails;
}) {
  const { t } = useTranslation("reservations");
  const fmt = useLocale();
  const p = useWatch({ control, name: `passengers.${index}` });
  const q = quotePassenger(journey, p?.boardingStopId, p?.dropOffStopId, p?.extraLuggageKg);
  return (
    <div className="passenger-price" aria-live="polite" data-testid={`price-${index}`}>
      <span>
        {t("counter.fare")}: <strong>{fmt.currency(q.fare, journey.currency)}</strong>
      </span>
      {q.luggageKg > 0 && (
        <span>
          {q.luggageFee === null
            ? t("counter.noLuggageRate")
            : t("counter.luggageFee", {
                kg: q.luggageKg,
                amount: fmt.currency(q.luggageFee, journey.currency),
              })}
        </span>
      )}
    </div>
  );
}

function TotalPrice({
  control,
  journey,
}: {
  control: Control<FormValues>;
  journey: JourneyDetails;
}) {
  const { t } = useTranslation("reservations");
  const fmt = useLocale();
  const passengers = useWatch({ control, name: "passengers" }) ?? [];
  const total = passengers.reduce(
    (sum, p) =>
      sum + quotePassenger(journey, p.boardingStopId, p.dropOffStopId, p.extraLuggageKg).total,
    0,
  );
  return (
    <div className="row-between card card-padded" aria-live="polite" data-testid="counter-total">
      <strong>{t("total")}</strong>
      <strong className="price">{fmt.currency(total, journey.currency)}</strong>
    </div>
  );
}
