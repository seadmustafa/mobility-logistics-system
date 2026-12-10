import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { CARGO_CURRENCY, CARGO_RATE_PER_KG } from "@/lib/cargo";
import { FormModal } from "@admin/components/forms/FormModal";
import { toast } from "@admin/components/feedback/toastStore";
import { Input } from "@admin/components/ui/Input";
import { Select } from "@admin/components/ui/Select";
import { useLocale } from "@admin/hooks/useLocale";
import type { Shipment } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { useSaveShipment } from "./queries";
import {
  ABROAD_PLACES,
  ALBANIA_CITIES,
  emptyShipment,
  quoteShipment,
  shipmentSchema,
  toFormValues,
  toRequest,
  type ShipmentFormValues,
} from "./shipmentForm";

interface Props {
  open: boolean;
  /** Edit this shipment (re-weighed, corrected); otherwise a new one taken at the counter. */
  shipment: Shipment | null;
  onClose: () => void;
}

/** Counter form and calculator: sender, receiver, contents, kilos and destination; the price follows live. */
export function ShipmentFormModal({ open, shipment, onClose }: Props) {
  const { t } = useTranslation(["shipments", "common", "errors"]);
  const fmt = useLocale();
  const save = useSaveShipment();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ShipmentFormValues>({
    resolver: zodResolver(shipmentSchema),
    defaultValues: emptyShipment,
  });

  useEffect(() => {
    if (open) {
      reset(shipment ? toFormValues(shipment) : emptyShipment);
      save.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shipment]);

  const [abroadCity, weightKg, direction] = useWatch({
    control,
    name: ["abroadCity", "weightKg", "direction"],
  });
  const quote = quoteShipment(abroadCity, weightKg);
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);

  const abroadOptions = ABROAD_PLACES.map((p) => ({
    value: p.name,
    label: `${p.name} (${p.country === "IT" ? t("lineIT") : t("lineFR")})`,
  }));
  if (shipment && !ABROAD_PLACES.some((p) => p.name === toFormValues(shipment).abroadCity)) {
    const city = toFormValues(shipment).abroadCity;
    abroadOptions.push({ value: city, label: city });
  }

  const onSubmit = handleSubmit((values) => {
    save.mutate(
      { id: shipment?.id, body: toRequest(values, shipment?.journey?.id) },
      {
        onSuccess: (saved) => {
          toast.success(
            t(shipment ? "updatedToast" : "createdToast", { number: saved.shipmentNumber }),
          );
          onClose();
        },
      },
    );
  });

  return (
    <FormModal
      open={open}
      title={shipment ? t("editTitle", { number: shipment.shipmentNumber }) : t("newTitle")}
      onClose={onClose}
      onSubmit={onSubmit}
      submitting={save.isPending}
      submitLabel={shipment ? undefined : t("create")}
      error={save.error ? errorMessage(save.error, t) : null}
      size="lg"
    >
      <fieldset className="stack-sm">
        <legend className="form-legend">{t("sender")}</legend>
        <div className="grid-2">
          <Input
            id="shp-first"
            label={t("firstName")}
            required
            error={err(errors.senderFirstName?.message)}
            {...register("senderFirstName")}
          />
          <Input
            id="shp-last"
            label={t("lastName")}
            required
            error={err(errors.senderLastName?.message)}
            {...register("senderLastName")}
          />
          <Input
            id="shp-passport"
            label={t("passport")}
            className="mono"
            error={err(errors.senderPassport?.message)}
            {...register("senderPassport")}
          />
          <Input
            id="shp-phone"
            type="tel"
            label={t("phone")}
            required
            placeholder="+355 69 123 4567"
            error={err(errors.senderPhone?.message)}
            {...register("senderPhone")}
          />
        </div>
      </fieldset>
      <fieldset className="stack-sm">
        <legend className="form-legend">{t("receiver")}</legend>
        <div className="grid-2">
          <Input
            id="shp-receiver"
            label={t("receiverName")}
            error={err(errors.receiverName?.message)}
            {...register("receiverName")}
          />
          <Input
            id="shp-receiver-phone"
            type="tel"
            label={t("receiverPhone")}
            error={err(errors.receiverPhone?.message)}
            {...register("receiverPhone")}
          />
        </div>
      </fieldset>
      <fieldset className="stack-sm">
        <legend className="form-legend">{t("parcel")}</legend>
        <div className="grid-2">
          <Select
            id="shp-direction"
            label={t("direction")}
            options={[
              { value: "OUT", label: t("directionOut") },
              { value: "IN", label: t("directionIn") },
            ]}
            {...register("direction")}
          />
          <Select
            id="shp-albania"
            label={direction === "OUT" ? t("from") : t("to")}
            required
            options={ALBANIA_CITIES.map((c) => ({ value: c, label: c }))}
            error={err(errors.albaniaCity?.message)}
            {...register("albaniaCity")}
          />
          <Select
            id="shp-abroad"
            label={direction === "OUT" ? t("to") : t("from")}
            required
            placeholder={t("chooseCity")}
            options={abroadOptions}
            error={err(errors.abroadCity?.message)}
            {...register("abroadCity")}
          />
          <Input
            id="shp-kg"
            label={t("weightKg")}
            required
            inputMode="decimal"
            error={err(errors.weightKg?.message)}
            {...register("weightKg")}
          />
        </div>
        <Input
          id="shp-description"
          label={t("description")}
          required
          placeholder={t("descriptionPlaceholder")}
          error={err(errors.description?.message)}
          {...register("description")}
        />
        <Input id="shp-notes" label={t("notes")} {...register("notes")} />
      </fieldset>
      <div className="passenger-price" aria-live="polite" data-testid="shipment-quote">
        <span>
          {t("rates", {
            it: fmt.currency(CARGO_RATE_PER_KG.IT, CARGO_CURRENCY),
            fr: fmt.currency(CARGO_RATE_PER_KG.FR, CARGO_CURRENCY),
          })}
        </span>
        <span>
          {t("price")}:{" "}
          <strong>{quote.amount == null ? "—" : fmt.currency(quote.amount, CARGO_CURRENCY)}</strong>
        </span>
      </div>
    </FormModal>
  );
}
