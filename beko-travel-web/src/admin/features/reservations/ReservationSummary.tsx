import { useTranslation } from "react-i18next";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { Button } from "@admin/components/ui/Button";
import { useLocale } from "@admin/hooks/useLocale";
import { fullName } from "@admin/utils/format";
import type { PassengerValues } from "./PassengerForm";

export interface SummaryModel {
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  currency: string;
  assignments: { passenger: PassengerValues; seatNumber: string }[];
}

interface Props {
  summary: SummaryModel;
  onConfirm: () => void;
  onBack: () => void;
  submitting: boolean;
}

/** Pre-confirmation summary. The total shown is an estimate; the backend computes the authoritative amount. */
export function ReservationSummary({ summary, onConfirm, onBack, submitting }: Props) {
  const { t } = useTranslation(["reservations", "common"]);
  const fmt = useLocale();
  const total = summary.price * summary.assignments.length;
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
        {summary.assignments.map(({ passenger, seatNumber }) => (
          <li key={seatNumber} className="row-between">
            <span>
              <strong>{fullName(passenger)}</strong>
              <span className="muted"> · {t("seatNumber", { seat: seatNumber })}</span>
            </span>
            <span>{fmt.currency(summary.price, summary.currency)}</span>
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
        <Button onClick={onConfirm} loading={submitting}>
          {t("confirmReservation")}
        </Button>
      </div>
    </section>
  );
}
