import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Armchair, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { toast } from "@admin/components/feedback/toastStore";
import { FormModal } from "@admin/components/forms/FormModal";
import { Button } from "@admin/components/ui/Button";
import { Input } from "@admin/components/ui/Input";
import { Modal } from "@admin/components/ui/Modal";
import { Pagination } from "@admin/components/ui/Pagination";
import { Select } from "@admin/components/ui/Select";
import { Table, type Column } from "@admin/components/ui/Table";
import { queryKeys } from "@admin/constants/queryKeys";
import { VanSeats } from "@admin/features/journeys/SeatMap";
import { busService } from "@admin/services/management/managementService";
import type { Bus, BusRequest, BusStatus, BusType, Seat, SeatPosition } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { useBusSeats, useBuses, useInvalidatingMutation, useStores } from "./queries";
import { useStatusToggle } from "./useStatusToggle";

const BUS_TYPES: BusType[] = ["STANDARD", "LUXURY", "DOUBLE_DECKER", "MINIBUS"];
const POSITIONS: SeatPosition[] = ["WINDOW", "AISLE", "MIDDLE"];
const LAYOUTS = ["SPRINTER_TRANSFER_45", "GRID", "NONE"] as const;
type LayoutKind = (typeof LAYOUTS)[number];

const busSchema = z.object({
  registrationNumber: z.string().trim().min(1, "validation.required").max(30, "validation.tooLong"),
  name: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  type: z.enum(BUS_TYPES as [BusType, ...BusType[]]),
  capacity: z
    .number({ error: "validation.number" })
    .int()
    .min(1, "validation.range")
    .max(120, "validation.range"),
  storeId: z.string().min(1, "validation.required"),
  layoutKind: z.enum(LAYOUTS),
  rows: z.number().int().min(1, "validation.range").max(30, "validation.range"),
  columns: z.number().int().min(1, "validation.range").max(6, "validation.range"),
  aisleAfterColumn: z.number().int().min(0).max(5),
});
type BusValues = z.infer<typeof busSchema>;

function BusForm({ bus, onClose }: { bus: Bus | null; onClose: () => void }) {
  const { t } = useTranslation(["management", "common", "journeys"]);
  const stores = useStores({ status: "ACTIVE", size: 100 });
  const [serverError, setServerError] = useState<string | null>(null);
  const save = useInvalidatingMutation(
    (body: BusRequest) => (bus ? busService.update(bus.id, body) : busService.create(body)),
    [queryKeys.buses.all],
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<BusValues>({
    resolver: zodResolver(busSchema),
    defaultValues: {
      registrationNumber: bus?.registrationNumber ?? "",
      name: bus?.name ?? "",
      // New vehicles default to the fleet's minibus: Sprinter Transfer 45, 17 seats sold.
      type: bus?.type ?? "MINIBUS",
      capacity: bus?.capacity ?? 17,
      storeId: bus?.storeId ?? "",
      layoutKind: "SPRINTER_TRANSFER_45" as LayoutKind,
      rows: 12,
      columns: 4,
      aisleAfterColumn: 2,
    },
  });
  const layoutKind = useWatch({ control, name: "layoutKind" });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);
  const onSubmit = handleSubmit((v) =>
    save.mutate(
      {
        registrationNumber: v.registrationNumber,
        name: v.name,
        type: v.type,
        capacity: v.capacity,
        storeId: v.storeId,
        layout:
          !bus && v.layoutKind === "GRID"
            ? { rows: v.rows, columns: v.columns, aisleAfterColumn: v.aisleAfterColumn || null }
            : null,
        layoutPreset: !bus && v.layoutKind === "SPRINTER_TRANSFER_45" ? v.layoutKind : null,
      },
      {
        onSuccess: () => {
          toast.success(t(bus ? "buses.updated" : "buses.created"));
          onClose();
        },
        onError: (e) => setServerError(errorMessage(e, t)),
      },
    ),
  );
  return (
    <FormModal
      open
      title={t(bus ? "buses.edit" : "buses.create")}
      onClose={onClose}
      onSubmit={onSubmit}
      submitting={save.isPending}
      error={serverError}
      size="lg"
    >
      <div className="grid-2">
        <Input
          id="b-reg"
          label={t("buses.registration")}
          required
          error={err(errors.registrationNumber?.message)}
          {...register("registrationNumber")}
        />
        <Input
          id="b-name"
          label={t("buses.name")}
          required
          error={err(errors.name?.message)}
          {...register("name")}
        />
        <Select
          id="b-type"
          label={t("buses.type")}
          options={BUS_TYPES.map((v) => ({ value: v, label: t(`journeys:busTypes.${v}`) }))}
          {...register("type")}
        />
        <Input
          id="b-cap"
          type="number"
          min={1}
          max={120}
          label={t("buses.capacity")}
          required
          error={err(errors.capacity?.message)}
          {...register("capacity", { valueAsNumber: true })}
        />
        <Select
          id="b-store"
          label={t("buses.store")}
          required
          placeholder={t("common:labels.select")}
          options={(stores.data?.items ?? []).map((s) => ({
            value: s.id,
            label: `${s.code} · ${s.name}`,
          }))}
          error={err(errors.storeId?.message)}
          {...register("storeId")}
        />
      </div>
      {!bus && (
        <fieldset className="stack-sm">
          <Select
            id="b-layout"
            label={t("buses.layout")}
            hint={layoutKind === "SPRINTER_TRANSFER_45" ? t("buses.layoutSprinterHint") : undefined}
            options={[
              { value: "SPRINTER_TRANSFER_45", label: t("buses.layoutSprinter") },
              { value: "GRID", label: t("buses.layoutGrid") },
              { value: "NONE", label: t("buses.layoutNone") },
            ]}
            {...register("layoutKind")}
          />
          {layoutKind === "GRID" && (
            <div className="grid-2">
              <Input
                id="b-rows"
                type="number"
                label={t("buses.rows")}
                error={err(errors.rows?.message)}
                {...register("rows", { valueAsNumber: true })}
              />
              <Input
                id="b-cols"
                type="number"
                label={t("buses.columns")}
                error={err(errors.columns?.message)}
                {...register("columns", { valueAsNumber: true })}
              />
              <Input
                id="b-aisle"
                type="number"
                label={t("buses.aisleAfter")}
                hint={t("buses.aisleHint")}
                {...register("aisleAfterColumn", { valueAsNumber: true })}
              />
            </div>
          )}
        </fieldset>
      )}
    </FormModal>
  );
}

const seatSchema = z.object({
  seatNumber: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{1,10}$/, "validation.code"),
  rowNumber: z.number().int().min(1, "validation.range").max(50, "validation.range"),
  columnNumber: z.number().int().min(1, "validation.range").max(10, "validation.range"),
  position: z.enum(POSITIONS as [SeatPosition, ...SeatPosition[]]),
});
type SeatValues = z.infer<typeof seatSchema>;

function SeatsDialog({ bus, onClose }: { bus: Bus; onClose: () => void }) {
  const { t } = useTranslation(["management", "common", "journeys"]);
  const seats = useBusSeats(bus.id);
  const invalidate = [queryKeys.buses.seats(bus.id), queryKeys.buses.all];
  const toggleSeat = useInvalidatingMutation(
    (seat: Seat) =>
      busService.updateSeat(bus.id, seat.id, {
        seatNumber: seat.seatNumber,
        rowNumber: seat.rowNumber,
        columnNumber: seat.columnNumber,
        position: seat.position,
        status: seat.status === "ACTIVE" ? "BLOCKED" : "ACTIVE",
      }),
    invalidate,
  );
  const addSeat = useInvalidatingMutation(
    (v: SeatValues) => busService.addSeats(bus.id, [v]),
    invalidate,
  );
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SeatValues>({
    resolver: zodResolver(seatSchema),
    defaultValues: { seatNumber: "", rowNumber: 1, columnNumber: 1, position: "WINDOW" },
  });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);

  return (
    <Modal open title={t("buses.seatsTitle", { name: bus.name })} onClose={onClose} size="lg">
      <div className="stack">
        <p className="muted">
          {t("buses.seatsHelp", { count: bus.seatCount, capacity: bus.capacity })}
        </p>
        <QueryState
          query={seats}
          isEmpty={(d) => d.length === 0}
          empty={<EmptyState title={t("buses.noSeats")} />}
        >
          {(list) => (
            <div className="seatmap-wrap">
              <VanSeats
                seats={list}
                label={t("buses.seatsTitle", { name: bus.name })}
                renderSeat={(s, style) => (
                  <button
                    key={s.id}
                    type="button"
                    style={style}
                    className={clsx(
                      "seat",
                      s.status === "ACTIVE" ? "seat-available" : "seat-blocked",
                    )}
                    aria-label={t("buses.toggleSeat", {
                      seat: s.seatNumber,
                      status: t(`common:status.${s.status}`),
                    })}
                    title={`${s.seatNumber} · ${t(`common:status.${s.status}`)}`}
                    disabled={toggleSeat.isPending}
                    onClick={() =>
                      toggleSeat.mutate(s, { onError: (e) => toast.error(errorMessage(e, t)) })
                    }
                  >
                    {s.seatNumber}
                  </button>
                )}
              />
            </div>
          )}
        </QueryState>
        <form
          className="stack-sm card card-padded"
          onSubmit={handleSubmit((v) =>
            addSeat.mutate(v, {
              onSuccess: () => {
                toast.success(t("buses.seatAdded"));
                reset();
              },
              onError: (e) => toast.error(errorMessage(e, t)),
            }),
          )}
          noValidate
        >
          <h3>{t("buses.addSeat")}</h3>
          <div className="filters">
            <Input
              id="s-num"
              label={t("buses.seatNumber")}
              error={err(errors.seatNumber?.message)}
              {...register("seatNumber")}
            />
            <Input
              id="s-row"
              type="number"
              label={t("buses.row")}
              error={err(errors.rowNumber?.message)}
              {...register("rowNumber", { valueAsNumber: true })}
            />
            <Input
              id="s-col"
              type="number"
              label={t("buses.column")}
              error={err(errors.columnNumber?.message)}
              {...register("columnNumber", { valueAsNumber: true })}
            />
            <Select
              id="s-pos"
              label={t("buses.position")}
              options={POSITIONS.map((p) => ({ value: p, label: t(`buses.positions.${p}`) }))}
              {...register("position")}
            />
          </div>
          <div>
            <Button type="submit" icon={<Plus size={16} />} loading={addSeat.isPending}>
              {t("buses.addSeat")}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

type Dialog = { kind: "form"; bus: Bus | null } | { kind: "seats"; bus: Bus } | null;

export function BusesSection() {
  const { t } = useTranslation(["management", "common", "journeys"]);
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState<Dialog>(null);
  const query = useBuses({ page, size: 20 });
  const toggle = useStatusToggle<BusStatus>(busService.changeStatus, [queryKeys.buses.all]);

  const columns: Column<Bus>[] = [
    {
      key: "reg",
      header: t("buses.registration"),
      render: (b) => <strong className="mono">{b.registrationNumber}</strong>,
    },
    { key: "name", header: t("buses.name"), render: (b) => b.name },
    {
      key: "type",
      header: t("buses.type"),
      render: (b) => t(`journeys:busTypes.${b.type}`),
      hideOnMobile: true,
    },
    {
      key: "capacity",
      header: t("buses.capacity"),
      render: (b) => `${b.seatCount} / ${b.capacity}`,
      align: "right",
    },
    { key: "store", header: t("buses.store"), render: (b) => b.storeCode },
    {
      key: "status",
      header: t("common:labels.status"),
      render: (b) => <StatusBadge status={b.status} />,
    },
    {
      key: "actions",
      header: t("common:labels.actions"),
      render: (b) => (
        <div className="row">
          <Button variant="ghost" size="sm" onClick={() => setDialog({ kind: "form", bus: b })}>
            {t("common:actions.edit")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Armchair size={14} />}
            onClick={() => setDialog({ kind: "seats", bus: b })}
          >
            {t("buses.manageSeats")}
          </Button>
          {b.status === "ACTIVE" ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  toggle.request({ id: b.id, name: b.registrationNumber, status: "MAINTENANCE" })
                }
              >
                {t("buses.maintenance")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  toggle.request({ id: b.id, name: b.registrationNumber, status: "INACTIVE" })
                }
              >
                {t("deactivate")}
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                toggle.request({ id: b.id, name: b.registrationNumber, status: "ACTIVE" })
              }
            >
              {t("activate")}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="stack">
      <div className="row-between">
        <h2>{t("tabs.buses")}</h2>
        <Button icon={<Plus size={16} />} onClick={() => setDialog({ kind: "form", bus: null })}>
          {t("buses.create")}
        </Button>
      </div>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={
          <EmptyState
            title={t("buses.empty")}
            action={
              <Button onClick={() => setDialog({ kind: "form", bus: null })}>
                {t("buses.create")}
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
              rowKey={(b) => b.id}
              caption={t("tabs.buses")}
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
      {dialog?.kind === "form" && <BusForm bus={dialog.bus} onClose={() => setDialog(null)} />}
      {dialog?.kind === "seats" && <SeatsDialog bus={dialog.bus} onClose={() => setDialog(null)} />}
      {toggle.dialog}
    </div>
  );
}
