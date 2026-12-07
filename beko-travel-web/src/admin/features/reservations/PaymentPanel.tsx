import { useState } from "react";
import { Banknote, CreditCard, ExternalLink, Printer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "@admin/components/feedback/toastStore";
import { QueryState } from "@admin/components/feedback/QueryState";
import { Badge } from "@admin/components/ui/Badge";
import { Button } from "@admin/components/ui/Button";
import { Card } from "@admin/components/ui/Card";
import { ConfirmDialog } from "@admin/components/ui/ConfirmDialog";
import { useAuth } from "@admin/features/auth/useAuth";
import { useLocale } from "@admin/hooks/useLocale";
import { reservationService } from "@admin/services/reservations/reservationService";
import type { PaymentMethod, Receipt, Reservation } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { useReceipt, useRecordPayment } from "./queries";

const STATUS_TONE = {
  NOT_FISCALIZED: "warning",
  PENDING: "warning",
  FISCALIZED: "success",
} as const;

/**
 * Payment of a confirmed reservation (on board or at the office): records it, which issues the fiscal invoice,
 * then prints the ticket with the invoice as a PDF.
 */
export function PaymentPanel({ reservation }: { reservation: Reservation }) {
  const { t } = useTranslation(["reservations", "common", "errors"]);
  const receipt = useReceipt(reservation.id);
  return (
    <Card title={t("payment.title")}>
      <QueryState query={receipt}>
        {(r) =>
          r ? (
            <PaidView reservation={reservation} receipt={r} />
          ) : (
            <UnpaidView reservation={reservation} />
          )
        }
      </QueryState>
    </Card>
  );
}

function UnpaidView({ reservation }: { reservation: Reservation }) {
  const { t } = useTranslation(["reservations", "common", "errors"]);
  const fmt = useLocale();
  const { user } = useAuth();
  const pay = useRecordPayment(reservation.id);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const canPay =
    !!user?.permissions.includes("PAYMENT_RECORD") &&
    (reservation.status === "CONFIRMED" || reservation.status === "COMPLETED");

  const onConfirm = () => {
    if (!method) return;
    pay.mutate(method, {
      onSuccess: (receipt) => {
        setMethod(null);
        toast.success(t("payment.paidToast", { number: receipt.receiptNumber }));
      },
      onError: (error) => {
        setMethod(null);
        toast.error(errorMessage(error, t));
      },
    });
  };

  return (
    <div className="stack">
      <p className="muted">{t("payment.notPaid")}</p>
      {canPay && (
        <div className="row no-print">
          <Button variant="primary" icon={<Banknote size={16} />} onClick={() => setMethod("CASH")}>
            {t("payment.cash")}
          </Button>
          <Button
            variant="secondary"
            icon={<CreditCard size={16} />}
            onClick={() => setMethod("CARD")}
          >
            {t("payment.card")}
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={method !== null}
        title={t("payment.confirmTitle")}
        message={t("payment.confirmMessage", {
          amount: fmt.currency(reservation.totalAmount, reservation.currency),
          method: t(`payment.method${method ?? "CASH"}`),
        })}
        confirmLabel={method === "CARD" ? t("payment.card") : t("payment.cash")}
        cancelLabel={t("common:actions.cancel", { defaultValue: "Cancel" })}
        loading={pay.isPending}
        destructive={false}
        onConfirm={onConfirm}
        onCancel={() => setMethod(null)}
      />
    </div>
  );
}

function PaidView({ reservation, receipt }: { reservation: Reservation; receipt: Receipt }) {
  const { t } = useTranslation(["reservations", "common", "errors"]);
  const fmt = useLocale();
  const [printing, setPrinting] = useState(false);

  const onPrint = async () => {
    setPrinting(true);
    try {
      const pdf = await reservationService.ticketPdf(reservation.id);
      const url = URL.createObjectURL(pdf);
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setPrinting(false);
    }
  };

  return (
    <div className="stack">
      <dl className="detail-grid">
        <div>
          <dt>{t("payment.invoice")}</dt>
          <dd className="mono">{receipt.receiptNumber}</dd>
        </div>
        <div>
          <dt>{t("payment.issuedAt")}</dt>
          <dd>{fmt.dateTime(receipt.issuedAt)}</dd>
        </div>
        <div>
          <dt>{t("payment.method")}</dt>
          <dd>
            {t(`payment.method${receipt.paymentMethod}`)} ·{" "}
            {fmt.currency(receipt.totalAmount, receipt.currency)}
          </dd>
        </div>
        <div>
          <dt>{t("payment.status")}</dt>
          <dd>
            <Badge tone={STATUS_TONE[receipt.fiscalStatus]}>
              {t(`payment.${receipt.fiscalStatus}`)}
            </Badge>
          </dd>
        </div>
        {receipt.iic && (
          <div>
            <dt>{t("payment.iic")}</dt>
            <dd className="mono small">{receipt.iic}</dd>
          </div>
        )}
        {receipt.fic && (
          <div>
            <dt>{t("payment.fic")}</dt>
            <dd className="mono small">{receipt.fic}</dd>
          </div>
        )}
      </dl>
      {reservation.status === "CANCELLED" && (
        <p className="muted small">{t("payment.cancelled")}</p>
      )}
      <div className="row no-print">
        <Button variant="primary" icon={<Printer size={16} />} onClick={onPrint} loading={printing}>
          {t("payment.printTicket")}
        </Button>
        {receipt.verifyUrl && (
          <a
            className="btn btn-secondary"
            href={receipt.verifyUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={16} aria-hidden="true" /> {t("payment.verify")}
          </a>
        )}
      </div>
    </div>
  );
}
