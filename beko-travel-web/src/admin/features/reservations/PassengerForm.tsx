import { useMemo } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Button } from "@admin/components/ui/Button";
import { Input } from "@admin/components/ui/Input";
import { passengersSchema, type PassengerValues } from "./passengerSchema";

export type { PassengerValues };

interface Props {
  seatNumbers: string[];
  defaultValues: PassengerValues[];
  onSubmit: (passengers: PassengerValues[]) => void;
  onBack: () => void;
}

export function PassengerForm({ seatNumbers, defaultValues, onSubmit, onBack }: Props) {
  const { t } = useTranslation(["reservations", "common"]);
  const schema = useMemo(() => passengersSchema(seatNumbers.length), [seatNumbers.length]);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<{ passengers: PassengerValues[] }>({
    resolver: zodResolver(schema),
    defaultValues: { passengers: defaultValues },
  });
  const { fields } = useFieldArray({ control, name: "passengers" });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);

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
              <Input
                id={`p${i}-email`}
                type="email"
                label={t("email")}
                autoComplete={i === 0 ? "email" : "off"}
                error={err(e?.email?.message)}
                {...register(`passengers.${i}.email`)}
              />
              <Input
                id={`p${i}-phone`}
                type="tel"
                label={t("phone")}
                placeholder="+355 69 123 4567"
                autoComplete={i === 0 ? "tel" : "off"}
                error={err(e?.phone?.message)}
                {...register(`passengers.${i}.phone`)}
              />
            </div>
          </fieldset>
        );
      })}
      <div className="row-between">
        <Button variant="secondary" onClick={onBack}>
          {t("common:actions.back")}
        </Button>
        <Button type="submit">{t("continueToSummary")}</Button>
      </div>
    </form>
  );
}
