import { Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";
import { useLocale } from "@admin/hooks/useLocale";
import type { JourneyCardModel } from "./mappers";

/** One departure on one line: when, where, free seats, price, and the action (sell at the counter / book). */
export function JourneyCard({ journey }: { journey: JourneyCardModel }) {
  const { t } = useTranslation("journeys");
  const fmt = useLocale();
  const { hasRole } = useAuth();
  const staff = hasRole("ADMIN", "STORE_MANAGER");
  return (
    <article className="card journey-row" aria-label={`${journey.origin} → ${journey.destination}`}>
      <div className="journey-row-when">
        <strong className="journey-times">
          <time dateTime={journey.departureTime}>{fmt.time(journey.departureTime)}</time>
        </strong>
        <span className="muted small">{fmt.date(journey.departureTime)}</span>
      </div>
      <div className="journey-row-route">
        <RouteLabel origin={journey.origin} destination={journey.destination} strong />
        <span className="muted small row-inline">
          <Users size={13} aria-hidden="true" />
          {t("availableSeats", { count: journey.availableSeats })}
        </span>
      </div>
      <p className="price journey-row-price">{fmt.currency(journey.price, journey.currency)}</p>
      <Link
        to={PATHS.journey(journey.id)}
        className={staff ? "btn btn-primary btn-md" : "btn btn-secondary btn-md"}
      >
        {staff ? t("sellTickets") : t("viewJourney")}
      </Link>
    </article>
  );
}
