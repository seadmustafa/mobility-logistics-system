import { useState, type ReactNode } from "react";
import {
  Banknote,
  CreditCard,
  Pencil,
  Plus,
  Printer,
  Truck,
  PackageCheck,
  XCircle,
  CheckCircle2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@admin/components/common/PageHeader";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { toast } from "@admin/components/feedback/toastStore";
import { Badge, type BadgeTone } from "@admin/components/ui/Badge";
import { Button } from "@admin/components/ui/Button";
import { ConfirmDialog } from "@admin/components/ui/ConfirmDialog";
import { Input } from "@admin/components/ui/Input";
import { Modal } from "@admin/components/ui/Modal";
import { Spinner } from "@admin/components/ui/Spinner";
import { Pagination } from "@admin/components/ui/Pagination";
import { Select } from "@admin/components/ui/Select";
import { Table, type Column } from "@admin/components/ui/Table";
import { useAuth } from "@admin/features/auth/useAuth";
import { openPdf } from "@admin/features/reservations/printPdf";
import { ShipmentFormModal } from "@admin/features/shipments/ShipmentFormModal";
import { usePayShipment, useShipments, useShipmentStatus } from "@admin/features/shipments/queries";
import { useDebouncedValue } from "@admin/hooks/useDebouncedValue";
import { useLocale } from "@admin/hooks/useLocale";
import { shipmentService } from "@admin/services/shipments/shipmentService";
import type { PaymentMethod, Shipment, ShipmentStatus } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";

const STATUSES: ShipmentStatus[] = [
  "REQUESTED",
  "ACCEPTED",
  "IN_TRANSIT",
  "DELIVERED",
  "CANCELLED",
];

const TONE: Record<ShipmentStatus, BadgeTone> = {
  REQUESTED: "warning",
  ACCEPTED: "info",
  IN_TRANSIT: "primary",
  DELIVERED: "success",
  CANCELLED: "danger",
};

/** The one next step of each status (website requests are accepted; paid parcels leave, then arrive). */
const NEXT_STEP: Partial<
  Record<ShipmentStatus, { status: ShipmentStatus; label: string; icon: typeof Truck }>
> = {
  REQUESTED: { status: "ACCEPTED", label: "accept", icon: CheckCircle2 },
  ACCEPTED: { status: "IN_TRANSIT", label: "markInTransit", icon: Truck },
  IN_TRANSIT: { status: "DELIVERED", label: "markDelivered", icon: PackageCheck },
};

function IconAction({
  label,
  icon,
  onClick,
  busy,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={busy}
    >
      {busy ? <Spinner size={16} /> : icon}
    </button>
  );
}

const isStatus = (v: string | null): v is ShipmentStatus => STATUSES.includes(v as ShipmentStatus);

/**
 * Suitcases, parcels and cargo: website requests waiting for the office, parcels taken at the counter, the
 * payment (fiscal receipt) and the printed shipment note. ADMIN and STORE_MANAGER.
 */
export default function ShipmentsPage() {
  const { t } = useTranslation(["shipments", "common", "errors"]);
  const fmt = useLocale();
  const { user } = useAuth();
  const canPay = !!user?.permissions.includes("PAYMENT_RECORD");
  const [searchParams] = useSearchParams();
  const initial = searchParams.get("status");
  const [status, setStatus] = useState<ShipmentStatus | "">(isStatus(initial) ? initial : "");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Shipment | null>(null);
  // ?new=1 (dashboard "New shipment") opens the form straight away.
  const [formOpen, setFormOpen] = useState(searchParams.get("new") === "1");
  const [paying, setPaying] = useState<Shipment | null>(null);
  const [cancelling, setCancelling] = useState<Shipment | null>(null);
  const [printingId, setPrintingId] = useState<string | null>(null);
  const debouncedQ = useDebouncedValue(q.trim());
  const query = useShipments({
    status: status || undefined,
    q: debouncedQ || undefined,
    page,
    size: 20,
  });
  const pay = usePayShipment();
  const move = useShipmentStatus();

  const openForm = (shipment: Shipment | null) => {
    setEditing(shipment);
    setFormOpen(true);
  };

  const changeStatus = (s: Shipment, next: ShipmentStatus, onDone?: () => void) =>
    move.mutate(
      { id: s.id, status: next },
      {
        onSuccess: () => {
          toast.success(
            t("statusToast", { number: s.shipmentNumber, status: t(`status.${next}`) }),
          );
          onDone?.();
        },
        onError: (error) => {
          toast.error(errorMessage(error, t));
          onDone?.();
        },
      },
    );

  const onPay = (method: PaymentMethod) => {
    if (!paying) return;
    pay.mutate(
      { id: paying.id, method },
      {
        onSuccess: (s) => {
          setPaying(null);
          toast.success(t("paidToast", { number: s.receipt?.receiptNumber ?? s.shipmentNumber }));
        },
        onError: (error) => {
          setPaying(null);
          toast.error(errorMessage(error, t));
        },
      },
    );
  };

  const print = async (s: Shipment) => {
    setPrintingId(s.id);
    try {
      openPdf(await shipmentService.notePdf(s.id));
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setPrintingId(null);
    }
  };

  const columns: Column<Shipment>[] = [
    {
      key: "number",
      header: t("number"),
      render: (s) => (
        <>
          <span className="mono nowrap">{s.shipmentNumber}</span>
          <span className="cell-sub">
            {t(`source.${s.source}`)} · {fmt.dateTime(s.createdAt)}
          </span>
        </>
      ),
    },
    {
      key: "sender",
      header: t("sender"),
      render: (s) => (
        <>
          {s.senderFirstName} {s.senderLastName}
          <span className="cell-sub">
            {s.senderPhone}
            {s.senderPassport ? ` · ${s.senderPassport}` : ""}
          </span>
        </>
      ),
    },
    {
      key: "route",
      header: t("route"),
      render: (s) => (
        <>
          <RouteLabel origin={s.originCity} destination={s.destinationCity} />
          <span className="cell-sub">{s.description}</span>
        </>
      ),
    },
    {
      key: "weight",
      header: t("weightKg"),
      render: (s) => `${s.weightKg} kg`,
      align: "right",
    },
    {
      key: "amount",
      header: t("price"),
      render: (s) => (
        <>
          {fmt.currency(s.amount, s.currency)}
          <span className="cell-sub">
            {s.paid ? t("paid") : t("unpaid")}
            {s.receipt ? ` · ${s.receipt.receiptNumber}` : ""}
          </span>
        </>
      ),
      align: "right",
    },
    {
      key: "status",
      header: t("common:labels.status"),
      render: (s) => <Badge tone={TONE[s.status]}>{t(`status.${s.status}`)}</Badge>,
    },
    {
      key: "actions",
      header: t("common:labels.actions"),
      render: (s) => {
        const open = s.status !== "CANCELLED" && s.status !== "DELIVERED";
        const editable = (s.status === "REQUESTED" || s.status === "ACCEPTED") && !s.paid;
        const nextStep = NEXT_STEP[s.status];
        return (
          <div className="shipment-actions">
            {canPay && !s.paid && open && (
              <Button size="sm" icon={<Banknote size={14} />} onClick={() => setPaying(s)}>
                {t("pay")}
              </Button>
            )}
            {nextStep && (s.paid || s.status === "REQUESTED") && (
              <Button
                size="sm"
                variant="secondary"
                icon={<nextStep.icon size={14} />}
                onClick={() => changeStatus(s, nextStep.status)}
              >
                {t(nextStep.label)}
              </Button>
            )}
            <IconAction
              label={t("print")}
              busy={printingId === s.id}
              onClick={() => void print(s)}
              icon={<Printer size={16} />}
            />
            {editable && (
              <IconAction
                label={t("common:actions.edit")}
                onClick={() => openForm(s)}
                icon={<Pencil size={16} />}
              />
            )}
            {editable && (
              <IconAction
                label={t("cancel")}
                onClick={() => setCancelling(s)}
                icon={<XCircle size={16} />}
              />
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="stack">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          <Button icon={<Plus size={16} />} onClick={() => openForm(null)}>
            {t("newShipment")}
          </Button>
        }
      />
      <div className="filters">
        <Input
          id="shpSearch"
          label={t("search")}
          placeholder={t("searchPlaceholder")}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
        />
        <Select
          id="shpStatus"
          label={t("common:labels.status")}
          value={status}
          placeholder={t("common:labels.all")}
          options={STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))}
          onChange={(e) => {
            setStatus(e.target.value as ShipmentStatus | "");
            setPage(0);
          }}
        />
      </div>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={<EmptyState title={t("empty")} />}
      >
        {(data) => (
          <>
            <Table columns={columns} rows={data.items} rowKey={(s) => s.id} caption={t("title")} />
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              onChange={setPage}
            />
          </>
        )}
      </QueryState>

      <ShipmentFormModal open={formOpen} shipment={editing} onClose={() => setFormOpen(false)} />

      <Modal
        open={paying !== null}
        title={t("payTitle")}
        onClose={() => setPaying(null)}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPaying(null)} disabled={pay.isPending}>
              {t("common:actions.cancel")}
            </Button>
            <Button
              variant="secondary"
              icon={<CreditCard size={16} />}
              loading={pay.isPending}
              onClick={() => onPay("CARD")}
            >
              {t("payCard")}
            </Button>
            <Button
              icon={<Banknote size={16} />}
              loading={pay.isPending}
              onClick={() => onPay("CASH")}
            >
              {t("payCash")}
            </Button>
          </>
        }
      >
        {paying && (
          <p>
            {t("payMessage", {
              number: paying.shipmentNumber,
              amount: fmt.currency(paying.amount, paying.currency),
            })}
          </p>
        )}
      </Modal>
      <ConfirmDialog
        open={cancelling !== null}
        title={t("cancelTitle")}
        message={t("cancelMessage", { number: cancelling?.shipmentNumber ?? "" })}
        confirmLabel={t("cancel")}
        cancelLabel={t("keep")}
        loading={move.isPending}
        onConfirm={() =>
          cancelling && changeStatus(cancelling, "CANCELLED", () => setCancelling(null))
        }
        onCancel={() => setCancelling(null)}
      />
    </div>
  );
}
