import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "@admin/components/feedback/toastStore";
import { FormModal } from "@admin/components/forms/FormModal";
import { Button } from "@admin/components/ui/Button";
import { ConfirmDialog } from "@admin/components/ui/ConfirmDialog";
import { Input } from "@admin/components/ui/Input";
import { Select } from "@admin/components/ui/Select";
import { queryKeys } from "@admin/constants/queryKeys";
import { PermissionGuard } from "@admin/features/auth/guards";
import { ManagedJourneys } from "@admin/features/journeys/ManagedJourneys";
import { journeyService } from "@admin/services/journeys/journeyService";
import type { Journey, JourneyRequest } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { isoToLocalDateTime, localDateTimeToIso } from "@admin/utils/format";
import { useBuses, useInvalidatingMutation, useRoutes, useStores } from "./queries";

const schema = z
  .object({
    routeId: z.string().min(1, "validation.required"),
    busId: z.string().min(1, "validation.required"),
    storeId: z.string().min(1, "validation.required"),
    departure: z.string().min(1, "validation.required"),
    arrival: z.string().min(1, "validation.required"),
    price: z.number({ error: "validation.number" }).min(0, "validation.range"),
    currency: z
      .string()
      .trim()
      .regex(/^[A-Z]{3}$/, "validation.currency"),
  })
  .refine((v) => !v.departure || !v.arrival || new Date(v.arrival) > new Date(v.departure), {
    path: ["arrival"],
    message: "validation.arrivalAfterDeparture",
  });
type JourneyValues = z.infer<typeof schema>;

function JourneyForm({ journey, onClose }: { journey: Journey | null; onClose: () => void }) {
  const { t } = useTranslation(["management", "common", "journeys"]);
  const routes = useRoutes({ status: "ACTIVE", size: 100 });
  const buses = useBuses({ status: "ACTIVE", size: 100 });
  const stores = useStores({ status: "ACTIVE", size: 100 });
  const [serverError, setServerError] = useState<string | null>(null);
  const save = useInvalidatingMutation(
    (body: JourneyRequest) =>
      journey ? journeyService.update(journey.id, body) : journeyService.create(body),
    [queryKeys.journeys.all, queryKeys.reports.all],
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<JourneyValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      routeId: journey?.routeId ?? "",
      busId: journey?.busId ?? "",
      storeId: journey?.storeId ?? "",
      departure: journey ? isoToLocalDateTime(journey.departureTime) : "",
      arrival: journey ? isoToLocalDateTime(journey.arrivalTime) : "",
      price: journey?.price ?? 0,
      currency: journey?.currency ?? "EUR",
    },
  });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);
  const onSubmit = handleSubmit((v) =>
    save.mutate(
      {
        routeId: v.routeId,
        busId: v.busId,
        storeId: v.storeId,
        departureTime: localDateTimeToIso(v.departure),
        arrivalTime: localDateTimeToIso(v.arrival),
        price: v.price,
        currency: v.currency,
      },
      {
        onSuccess: () => {
          toast.success(t(journey ? "journeys.updated" : "journeys.created"));
          onClose();
        },
        onError: (e) => setServerError(errorMessage(e, t)),
      },
    ),
  );
  return (
    <FormModal
      open
      title={t(journey ? "journeys.edit" : "journeys.create")}
      onClose={onClose}
      onSubmit={onSubmit}
      submitting={save.isPending}
      error={serverError}
      size="lg"
    >
      <div className="grid-2">
        <Select
          id="j-route"
          label={t("journeys:route")}
          required
          placeholder={t("common:labels.select")}
          options={(routes.data?.items ?? []).map((r) => ({
            value: r.id,
            label: `${r.code} · ${r.name}`,
          }))}
          error={err(errors.routeId?.message)}
          {...register("routeId")}
        />
        <Select
          id="j-bus"
          label={t("journeys:bus")}
          required
          placeholder={t("common:labels.select")}
          options={(buses.data?.items ?? []).map((b) => ({
            value: b.id,
            label: `${b.registrationNumber} · ${b.name}`,
          }))}
          error={err(errors.busId?.message)}
          {...register("busId")}
        />
        <Select
          id="j-store"
          label={t("journeys:store")}
          required
          placeholder={t("common:labels.select")}
          options={(stores.data?.items ?? []).map((s) => ({
            value: s.id,
            label: `${s.code} · ${s.name}`,
          }))}
          error={err(errors.storeId?.message)}
          {...register("storeId")}
        />
        <span className="hide-mobile" />
        <Input
          id="j-dep"
          type="datetime-local"
          label={t("journeys:departure")}
          required
          error={err(errors.departure?.message)}
          {...register("departure")}
        />
        <Input
          id="j-arr"
          type="datetime-local"
          label={t("journeys:arrival")}
          required
          error={err(errors.arrival?.message)}
          {...register("arrival")}
        />
        <Input
          id="j-price"
          type="number"
          step="0.01"
          min={0}
          label={t("journeys:price")}
          required
          error={err(errors.price?.message)}
          {...register("price", { valueAsNumber: true })}
        />
        <Input
          id="j-cur"
          label={t("journeys.currency")}
          required
          maxLength={3}
          error={err(errors.currency?.message)}
          {...register("currency")}
        />
      </div>
      <p className="muted small">{t("journeys.timezoneHint")}</p>
    </FormModal>
  );
}

export function JourneysSection() {
  const { t } = useTranslation(["management", "common"]);
  const [editing, setEditing] = useState<Journey | null | "new">(null);
  const [cancelling, setCancelling] = useState<Journey | null>(null);
  const cancel = useInvalidatingMutation(
    (id: string) => journeyService.cancel(id),
    [queryKeys.journeys.all, queryKeys.reservations.all, queryKeys.reports.all],
  );

  return (
    <div className="stack">
      <div className="row-between">
        <h2>{t("tabs.journeys")}</h2>
        <PermissionGuard permissions={["JOURNEY_CREATE"]}>
          <Button icon={<Plus size={16} />} onClick={() => setEditing("new")}>
            {t("journeys.create")}
          </Button>
        </PermissionGuard>
      </div>
      <ManagedJourneys
        actions={(j) => (
          <>
            <PermissionGuard permissions={["JOURNEY_UPDATE"]}>
              {j.status === "SCHEDULED" && (
                <Button variant="ghost" size="sm" onClick={() => setEditing(j)}>
                  {t("common:actions.edit")}
                </Button>
              )}
            </PermissionGuard>
            <PermissionGuard permissions={["JOURNEY_CANCEL"]}>
              {(j.status === "SCHEDULED" || j.status === "BOARDING") && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-danger"
                  onClick={() => setCancelling(j)}
                >
                  {t("common:actions.cancel")}
                </Button>
              )}
            </PermissionGuard>
          </>
        )}
      />
      {editing && (
        <JourneyForm
          journey={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={!!cancelling}
        title={t("journeys.cancelTitle", { route: cancelling?.routeCode ?? "" })}
        message={t("journeys.cancelMessage")}
        confirmLabel={t("journeys.cancelJourney")}
        cancelLabel={t("journeys.keepJourney")}
        loading={cancel.isPending}
        onCancel={() => setCancelling(null)}
        onConfirm={() =>
          cancelling &&
          cancel.mutate(cancelling.id, {
            onSuccess: () => {
              toast.success(t("journeys.cancelled"));
              setCancelling(null);
            },
            onError: (e) => {
              toast.error(errorMessage(e, t));
              setCancelling(null);
            },
          })
        }
      />
    </div>
  );
}
