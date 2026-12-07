import { CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { Button } from "@admin/components/ui/Button";
import { Card } from "@admin/components/ui/Card";
import { useLocale } from "@admin/hooks/useLocale";
import type { CheckIn } from "@admin/types/api";
import { fullName } from "@admin/utils/format";

interface Props {
  result: CheckIn;
  onCheckIn: () => void;
  checkingIn: boolean;
}

export function CheckInResult({ result, onCheckIn, checkingIn }: Props) {
  const { t } = useTranslation(["checkin", "reservations"]);
  const fmt = useLocale();
  const checkedIn = result.checkInStatus === "CHECKED_IN";
  const canCheckIn =
    !checkedIn && result.ticketStatus === "ACTIVE" && result.reservationStatus === "CONFIRMED";
  return (
    <Card
      title={<span className="mono">{result.ticketNumber}</span>}
      actions={<StatusBadge status={result.reservationStatus} />}
    >
      <dl className="detail-grid">
        <div>
          <dt>{t("reservations:passengers")}</dt>
          <dd>
            <ul className="plain-list">
              {result.passengers.map((p) => (
                <li key={p.id}>
                  {fullName(p)} ·{" "}
                  <strong>{t("reservations:seatNumber", { seat: p.seatNumber })}</strong>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt>{t("reservations:journey")}</dt>
          <dd>
            <RouteLabel origin={result.journey.origin} destination={result.journey.destination} />
            <span className="muted"> · {fmt.dateTime(result.journey.departureTime)}</span>
          </dd>
        </div>
        <div>
          <dt>{t("reservationNumber")}</dt>
          <dd className="mono">{result.reservationNumber}</dd>
        </div>
        <div>
          <dt>{t("ticketStatus")}</dt>
          <dd>
            <StatusBadge status={result.ticketStatus} />
          </dd>
        </div>
      </dl>
      {checkedIn ? (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />{" "}
          {t("alreadyCheckedIn", { time: fmt.dateTime(result.checkedInAt) })}
        </div>
      ) : (
        <Button onClick={onCheckIn} loading={checkingIn} disabled={!canCheckIn}>
          {t("checkIn")}
        </Button>
      )}
    </Card>
  );
}
