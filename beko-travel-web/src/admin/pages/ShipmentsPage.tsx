import { useState } from "react";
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
  const [formOpen, setFormOpen] = useState(false);
  const [paying, setPaying] = useState<{ shipment: Shipment; method: PaymentMethod } | null>(null);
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

  const onPay = () => {
    if (!paying) return;
    pay.mutate(
      { id: paying.shipment.id, method: paying.method },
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
        return (
          <div className="shipment-actions">
            {s.status === "REQUESTED" && (
              <Button
                size="sm"
                icon={<CheckCircle2 size={14} />}
                onClick={() => changeStatus(s, "ACCEPTED")}
              >
                {t("accept")}
              </Button>
            )}
            {canPay && !s.paid && open && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Banknote size={14} />}
                  onClick={() => setPaying({ shipment: s, method: "CASH" })}
                >
                  {t("payCash")}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<CreditCard size={14} />}
                  onClick={() => setPaying({ shipment: s, method: "CARD" })}
                >
                  {t("payCard")}
                </Button>
              </>
            )}
            {s.status === "ACCEPTED" && (
              <Button
                size="sm"
                variant="secondary"
                icon={<Truck size={14} />}
                onClick={() => changeStatus(s, "IN_TRANSIT")}
              >
                {t("markInTransit")}
              </Button>
            )}
            {s.status === "IN_TRANSIT" && (
              <Button
                size="sm"
                variant="secondary"
                icon={<PackageCheck size={14} />}
                onClick={() => changeStatus(s, "DELIVERED")}
              >
                {t("markDelivered")}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              icon={<Printer size={14} />}
              loading={printingId === s.id}
              onClick={() => void print(s)}
            >
              {t("print")}
            </Button>
            {editable && (
              <Button
                size="sm"
                variant="ghost"
                icon={<Pencil size={14} />}
                onClick={() => openForm(s)}
              >
                {t("common:actions.edit")}
              </Button>
            )}
            {editable && (
              <Button
                size="sm"
                variant="ghost"
                icon={<XCircle size={14} />}
                onClick={() => setCancelling(s)}
              >
                {t("cancel")}
              </Button>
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

      <ConfirmDialog
        open={paying !== null}
        title={t("payTitle")}
        message={
          paying
            ? t("payMessage", {
                number: paying.shipment.shipmentNumber,
                amount: fmt.currency(paying.shipment.amount, paying.shipment.currency),
                method: paying.method === "CASH" ? t("payCash") : t("payCard"),
              })
            : ""
        }
        confirmLabel={paying?.method === "CARD" ? t("payCard") : t("payCash")}
        cancelLabel={t("common:actions.cancel")}
        loading={pay.isPending}
        destructive={false}
        onConfirm={onPay}
        onCancel={() => setPaying(null)}
      />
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
