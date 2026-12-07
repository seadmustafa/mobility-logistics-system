import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { PATHS } from "@admin/constants/routes";
import { useLocale } from "@admin/hooks/useLocale";
import type { ReservationCardModel } from "./mappers";

export function ReservationCard({ reservation }: { reservation: ReservationCardModel }) {
  const { t } = useTranslation(["reservations", "common"]);
  const fmt = useLocale();
  return (
    <article className="card card-padded reservation-card" aria-label={reservation.number}>
      <div className="stack-sm">
        <p className="mono small muted">{reservation.number}</p>
        <RouteLabel origin={reservation.origin} destination={reservation.destination} strong />
        <p className="muted">
          {fmt.date(reservation.departureTime)} · {fmt.time(reservation.departureTime)}
        </p>
      </div>
      <div className="reservation-card-side">
        <StatusBadge status={reservation.status} />
        <span>{fmt.currency(reservation.totalAmount, reservation.currency)}</span>
        <Link to={PATHS.reservation(reservation.id)} className="btn btn-secondary btn-sm">
          {t("common:actions.view")}
        </Link>
      </div>
    </article>
  );
}
