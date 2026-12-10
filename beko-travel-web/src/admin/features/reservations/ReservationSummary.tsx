import { Banknote, CreditCard } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { Button } from "@admin/components/ui/Button";
import { useLocale } from "@admin/hooks/useLocale";
import type { PaymentMethod } from "@admin/types/api";
import { fullName } from "@admin/utils/format";
import type { PassengerValues } from "./PassengerForm";

export interface SummaryAssignment {
  passenger: PassengerValues;
  seatNumber: string;
  /** The passenger's own trip at the counter. */
  from?: string;
  to?: string;
  fare: number;
  luggageKg?: number;
  luggageFee?: number | null;
}

export interface SummaryModel {
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  currency: string;
  assignments: SummaryAssignment[];
}

interface Props {
  summary: SummaryModel;
  /** Reserve only (the customer pays later). */
  onConfirm: () => void;
  /** At the counter with PAYMENT_RECORD: sell, take the payment and issue the ticket in one step. */
  onSell?: (method: PaymentMethod) => void;
  onBack: () => void;
  submitting: boolean;
}

/** Pre-confirmation summary. The total shown is an estimate; the backend computes the authoritative amount. */
export function ReservationSummary({ summary, onConfirm, onSell, onBack, submitting }: Props) {
  const { t } = useTranslation(["reservations", "common"]);
  const fmt = useLocale();
  const total = summary.assignments.reduce((sum, a) => sum + a.fare + (a.luggageFee ?? 0), 0);
  return (
    <section className="stack" aria-labelledby="summary-title">
      <h2 id="summary-title">{t("summaryTitle")}</h2>
      <dl className="summary-list card card-padded">
        <div>
          <dt>{t("journey")}</dt>
          <dd>
            <RouteLabel origin={summary.origin} destination={summary.destination} />
          </dd>
        </div>
        <div>
          <dt>{t("date")}</dt>
          <dd>{fmt.longDate(summary.departureTime)}</dd>
        </div>
        <div>
          <dt>{t("departure")}</dt>
          <dd>{fmt.time(summary.departureTime)}</dd>
        </div>
        <div>
          <dt>{t("arrival")}</dt>
          <dd>{fmt.dateTime(summary.arrivalTime)}</dd>
        </div>
      </dl>
      <ul className="stack-sm card card-padded" aria-label={t("passengers")}>
        {summary.assignments.map((a) => (
          <li key={a.seatNumber} className="stack-sm">
            <div className="row-between">
              <span>
                <strong>{fullName(a.passenger)}</strong>
                <span className="muted"> · {t("seatNumber", { seat: a.seatNumber })}</span>
                {a.passenger.passportNumber && (
                  <span className="muted mono"> · {a.passenger.passportNumber.toUpperCase()}</span>
                )}
                {a.from && a.to && (
                  <span className="muted">
                    {" "}
                    · {a.from} → {a.to}
                  </span>
                )}
              </span>
              <span>{fmt.currency(a.fare, summary.currency)}</span>
            </div>
            {!!a.luggageKg && a.luggageFee != null && (
              <div className="row-between muted small">
                <span>{t("counter.extraLuggageLine", { kg: a.luggageKg })}</span>
                <span>{fmt.currency(a.luggageFee, summary.currency)}</span>
              </div>
            )}
          </li>
        ))}
        <li className="row-between summary-total">
          <strong>{t("total")}</strong>
          <strong>{fmt.currency(total, summary.currency)}</strong>
        </li>
      </ul>
      <div className="row-between">
        <Button variant="secondary" onClick={onBack} disabled={submitting}>
          {t("common:actions.back")}
        </Button>
        <div className="row">
          {onSell ? (
            <>
              <Button variant="secondary" onClick={onConfirm} disabled={submitting}>
                {t("counter.reserveOnly")}
              </Button>
              <Button
                icon={<CreditCard size={16} />}
                variant="secondary"
                onClick={() => onSell("CARD")}
                loading={submitting}
              >
                {t("counter.sellCard")}
              </Button>
              <Button
                icon={<Banknote size={16} />}
                onClick={() => onSell("CASH")}
                loading={submitting}
              >
                {t("counter.sellCash")}
              </Button>
            </>
          ) : (
            <Button onClick={onConfirm} loading={submitting}>
              {t("confirmReservation")}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
