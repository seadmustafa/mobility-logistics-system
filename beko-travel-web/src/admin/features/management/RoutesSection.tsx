import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MapPin, Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { toast } from "@admin/components/feedback/toastStore";
import { FormModal } from "@admin/components/forms/FormModal";
import { Button } from "@admin/components/ui/Button";
import { Input } from "@admin/components/ui/Input";
import { Modal } from "@admin/components/ui/Modal";
import { Pagination } from "@admin/components/ui/Pagination";
import { Table, type Column } from "@admin/components/ui/Table";
import { queryKeys } from "@admin/constants/queryKeys";
import { routeService } from "@admin/services/management/managementService";
import type {
  Route,
  RouteRequest,
  RouteStatus,
  RouteStop,
  RouteStopRequest,
} from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { useInvalidatingMutation, useRoutes } from "./queries";
import { useStatusToggle } from "./useStatusToggle";

const routeSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{2,20}$/, "validation.code"),
    name: z.string().trim().min(1, "validation.required").max(150, "validation.tooLong"),
    origin: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
    destination: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  })
  .refine((v) => v.origin.toLowerCase() !== v.destination.toLowerCase(), {
    path: ["destination"],
    message: "validation.differentFromOrigin",
  });
type RouteValues = z.infer<typeof routeSchema>;

function RouteForm({ route, onClose }: { route: Route | null; onClose: () => void }) {
  const { t } = useTranslation(["management", "common"]);
  const [serverError, setServerError] = useState<string | null>(null);
  const save = useInvalidatingMutation(
    (body: RouteRequest) =>
      route ? routeService.update(route.id, body) : routeService.create(body),
    [queryKeys.routes.all],
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RouteValues>({
    resolver: zodResolver(routeSchema),
    defaultValues: {
      code: route?.code ?? "",
      name: route?.name ?? "",
      origin: route?.origin ?? "",
      destination: route?.destination ?? "",
    },
  });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);
  const onSubmit = handleSubmit((v) =>
    save.mutate(
      { ...v, code: route ? undefined : v.code },
      {
        onSuccess: () => {
          toast.success(t(route ? "routes.updated" : "routes.created"));
          onClose();
        },
        onError: (e) => setServerError(errorMessage(e, t)),
      },
    ),
  );
  return (
    <FormModal
      open
      title={t(route ? "routes.edit" : "routes.create")}
      onClose={onClose}
      onSubmit={onSubmit}
      submitting={save.isPending}
      error={serverError}
    >
      <div className="grid-2">
        <Input
          id="r-code"
          label={t("routes.code")}
          required
          disabled={!!route}
          error={err(errors.code?.message)}
          {...register("code")}
        />
        <Input
          id="r-name"
          label={t("routes.name")}
          required
          error={err(errors.name?.message)}
          {...register("name")}
        />
        <Input
          id="r-origin"
          label={t("routes.origin")}
          required
          error={err(errors.origin?.message)}
          {...register("origin")}
        />
        <Input
          id="r-dest"
          label={t("routes.destination")}
          required
          error={err(errors.destination?.message)}
          {...register("destination")}
        />
      </div>
      {!route && <p className="muted small">{t("routes.stopsAfterCreate")}</p>}
    </FormModal>
  );
}

const optionalMinutes = z.union([
  z.nan(),
  z.number().int().min(0, "validation.range").max(10080, "validation.range"),
]);
const stopSchema = z.object({
  stopName: z.string().trim().min(1, "validation.required").max(150, "validation.tooLong"),
  city: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  country: z
    .string()
    .trim()
    .regex(/^[A-Z]{2}$/, "validation.country"),
  sequenceNumber: z
    .number({ error: "validation.number" })
    .int()
    .min(1, "validation.range")
    .max(100, "validation.range"),
  arrivalOffsetMinutes: optionalMinutes,
  departureOffsetMinutes: optionalMinutes,
  fare: z.union([z.nan(), z.number().min(0, "validation.range").max(100000, "validation.range")]),
});
type StopValues = z.infer<typeof stopSchema>;

const toNullable = (n: number) => (Number.isNaN(n) ? null : n);

function StopsDialog({ route: initialRoute, onClose }: { route: Route; onClose: () => void }) {
  const { t } = useTranslation(["management", "common"]);
  const [editing, setEditing] = useState<RouteStop | null>(null);
  const detail = useQuery({
    queryKey: [...queryKeys.routes.all, "detail", initialRoute.id],
    queryFn: () => routeService.get(initialRoute.id),
    initialData: initialRoute,
  });
  const route = detail.data;
  const stops = [...route.stops].sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  const save = useInvalidatingMutation(
    (body: RouteStopRequest) =>
      editing
        ? routeService.updateStop(route.id, editing.id, body)
        : routeService.addStop(route.id, body),
    [queryKeys.routes.all],
  );
  const blank: StopValues = {
    stopName: "",
    city: "",
    country: "AL",
    sequenceNumber: stops.length + 1,
    arrivalOffsetMinutes: NaN,
    departureOffsetMinutes: NaN,
    fare: NaN,
  };
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StopValues>({ resolver: zodResolver(stopSchema), defaultValues: blank });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);

  const edit = (s: RouteStop) => {
    setEditing(s);
    reset({
      ...s,
      arrivalOffsetMinutes: s.arrivalOffsetMinutes ?? NaN,
      departureOffsetMinutes: s.departureOffsetMinutes ?? NaN,
      fare: s.fare ?? NaN,
    });
  };

  return (
    <Modal open title={t("routes.stopsTitle", { code: route.code })} onClose={onClose} size="lg">
      <div className="stack">
        {stops.length === 0 ? (
          <EmptyState title={t("routes.noStops")} />
        ) : (
          <ol className="stop-list">
            {stops.map((s) => (
              <li key={s.id}>
                <span className="stop-dot" aria-hidden="true" />
                <span>
                  <strong>
                    {s.sequenceNumber}. {s.stopName}
                  </strong>
                  <span className="muted">
                    {" "}
                    · {s.city}, {s.country} ·{" "}
                    {t("routes.offsets", {
                      arrival: s.arrivalOffsetMinutes ?? "—",
                      departure: s.departureOffsetMinutes ?? "—",
                    })}
                    {s.fare != null && (
                      <>
                        {" "}
                        · <strong>{t("routes.fareValue", { fare: s.fare })}</strong>
                      </>
                    )}
                  </span>
                </span>
                <Button variant="ghost" size="sm" onClick={() => edit(s)}>
                  {t("common:actions.edit")}
                </Button>
              </li>
            ))}
          </ol>
        )}
        <form
          className="stack-sm card card-padded"
          noValidate
          onSubmit={handleSubmit((v) =>
            save.mutate(
              {
                ...v,
                arrivalOffsetMinutes: toNullable(v.arrivalOffsetMinutes),
                departureOffsetMinutes: toNullable(v.departureOffsetMinutes),
                fare: toNullable(v.fare),
              },
              {
                onSuccess: () => {
                  toast.success(t("routes.stopSaved"));
                  setEditing(null);
                  reset({ ...blank, sequenceNumber: stops.length + (editing ? 1 : 2) });
                },
                onError: (e) => toast.error(errorMessage(e, t)),
              },
            ),
          )}
        >
          <h3>{editing ? t("routes.editStop") : t("routes.addStop")}</h3>
          <div className="grid-2">
            <Input
              id="st-name"
              label={t("routes.stopName")}
              required
              error={err(errors.stopName?.message)}
              {...register("stopName")}
            />
            <Input
              id="st-city"
              label={t("routes.city")}
              required
              error={err(errors.city?.message)}
              {...register("city")}
            />
            <Input
              id="st-country"
              label={t("stores.country")}
              required
              maxLength={2}
              error={err(errors.country?.message)}
              {...register("country")}
            />
            <Input
              id="st-seq"
              type="number"
              label={t("routes.sequence")}
              required
              error={err(errors.sequenceNumber?.message)}
              {...register("sequenceNumber", { valueAsNumber: true })}
            />
            <Input
              id="st-arr"
              type="number"
              label={t("routes.arrivalOffset")}
              hint={t("routes.offsetHint")}
              error={err(errors.arrivalOffsetMinutes?.message)}
              {...register("arrivalOffsetMinutes", { valueAsNumber: true })}
            />
            <Input
              id="st-dep"
              type="number"
              label={t("routes.departureOffset")}
              error={err(errors.departureOffsetMinutes?.message)}
              {...register("departureOffsetMinutes", { valueAsNumber: true })}
            />
            <Input
              id="st-fare"
              type="number"
              step="0.01"
              min={0}
              label={t("routes.fare")}
              hint={t("routes.fareHint")}
              error={err(errors.fare?.message)}
              {...register("fare", { valueAsNumber: true })}
            />
          </div>
          <div className="row">
            <Button type="submit" icon={<Plus size={16} />} loading={save.isPending}>
              {editing ? t("common:actions.save") : t("routes.addStop")}
            </Button>
            {editing && (
              <Button
                variant="ghost"
                onClick={() => {
                  setEditing(null);
                  reset(blank);
                }}
              >
                {t("common:actions.cancel")}
              </Button>
            )}
          </div>
        </form>
      </div>
    </Modal>
  );
}

type Dialog = { kind: "form"; route: Route | null } | { kind: "stops"; route: Route } | null;

export function RoutesSection() {
  const { t } = useTranslation(["management", "common"]);
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState<Dialog>(null);
  const query = useRoutes({ page, size: 20 });
  const toggle = useStatusToggle<RouteStatus>(routeService.changeStatus, [queryKeys.routes.all]);

  const columns: Column<Route>[] = [
    {
      key: "code",
      header: t("routes.route"),
      render: (r) => (
        <>
          <strong className="mono">{r.code}</strong> <span className="muted">{r.name}</span>
        </>
      ),
    },
    {
      key: "path",
      header: t("routes.originDestination"),
      render: (r) => <RouteLabel origin={r.origin} destination={r.destination} />,
    },
    { key: "stops", header: t("routes.stops"), render: (r) => r.stops.length, align: "right" },
    {
      key: "status",
      header: t("common:labels.status"),
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "actions",
      header: t("common:labels.actions"),
      render: (r) => (
        <div className="row">
          <Button variant="ghost" size="sm" onClick={() => setDialog({ kind: "form", route: r })}>
            {t("common:actions.edit")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<MapPin size={14} />}
            onClick={() => setDialog({ kind: "stops", route: r })}
          >
            {t("routes.manageStops")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              toggle.request({
                id: r.id,
                name: r.code,
                status: r.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
              })
            }
          >
            {r.status === "ACTIVE" ? t("deactivate") : t("activate")}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="stack">
      <div className="row-between">
        <h2>{t("tabs.routes")}</h2>
        <Button icon={<Plus size={16} />} onClick={() => setDialog({ kind: "form", route: null })}>
          {t("routes.create")}
        </Button>
      </div>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={
          <EmptyState
            title={t("routes.empty")}
            action={
              <Button onClick={() => setDialog({ kind: "form", route: null })}>
                {t("routes.create")}
              </Button>
            }
          />
        }
      >
        {(data) => (
          <>
            <Table
              columns={columns}
              rows={data.items}
              rowKey={(r) => r.id}
              caption={t("tabs.routes")}
            />
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              onChange={setPage}
            />
          </>
        )}
      </QueryState>
      {dialog?.kind === "form" && (
        <RouteForm route={dialog.route} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "stops" && (
        <StopsDialog route={dialog.route} onClose={() => setDialog(null)} />
      )}
      {toggle.dialog}
    </div>
  );
}
