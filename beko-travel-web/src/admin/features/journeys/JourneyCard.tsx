import { Clock, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { PATHS } from "@admin/constants/routes";
import { useLocale } from "@admin/hooks/useLocale";
import type { JourneyCardModel } from "./mappers";

export function JourneyCard({ journey }: { journey: JourneyCardModel }) {
  const { t } = useTranslation("journeys");
  const fmt = useLocale();
  return (
    <article
      className="card card-padded journey-card"
      aria-label={`${journey.origin} → ${journey.destination}`}
    >
      <div className="journey-card-main">
        <RouteLabel origin={journey.origin} destination={journey.destination} strong />
        <p className="muted">{fmt.date(journey.departureTime)}</p>
        <p className="journey-times">
          <time dateTime={journey.departureTime}>{fmt.time(journey.departureTime)}</time>
          {" → "}
          <time dateTime={journey.arrivalTime}>{fmt.time(journey.arrivalTime)}</time>
        </p>
        <p className="row muted small">
          <span className="row-inline">
            <Clock size={14} aria-hidden="true" /> {t("duration", journey.duration)}
          </span>
          <span className="row-inline">
            <Users size={14} aria-hidden="true" />{" "}
            {t("availableSeats", { count: journey.availableSeats })}
          </span>
        </p>
      </div>
      <div className="journey-card-side">
        <p className="price">{fmt.currency(journey.price, journey.currency)}</p>
        <Link to={PATHS.journey(journey.id)} className="btn btn-secondary btn-md">
          {t("viewJourney")}
        </Link>
      </div>
    </article>
  );
}
