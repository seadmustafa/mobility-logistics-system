import { useTranslation } from "react-i18next";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { Card } from "@admin/components/ui/Card";
import { useLocale } from "@admin/hooks/useLocale";
import type { JourneyDetails } from "@admin/types/api";

/** The trip at a glance; the full list of stops opens on demand. */
export function JourneyDetailsCard({ journey }: { journey: JourneyDetails }) {
  const { t } = useTranslation("journeys");
  const fmt = useLocale();
  return (
    <Card
      title={<RouteLabel origin={journey.route.origin} destination={journey.route.destination} />}
      actions={<StatusBadge status={journey.status} />}
    >
      <dl className="detail-grid">
        <div>
          <dt>{t("departure")}</dt>
          <dd>{fmt.dateTime(journey.departureTime)}</dd>
        </div>
        <div>
          <dt>{t("arrival")}</dt>
          <dd>{fmt.dateTime(journey.arrivalTime)}</dd>
        </div>
        <div>
          <dt>{t("price")}</dt>
          <dd className="price">{fmt.currency(journey.price, journey.currency)}</dd>
        </div>
        <div>
          <dt>{t("availableShort")}</dt>
          <dd>{t("seatsOf", { available: journey.availableSeats, total: journey.totalSeats })}</dd>
        </div>
        <div>
          <dt>{t("bus")}</dt>
          <dd>
            {journey.bus.name} · {t(`busTypes.${journey.bus.type}`)}
          </dd>
        </div>
      </dl>
      {journey.route.stops.length > 0 && (
        <details className="stops-details">
          <summary>{t("stopsCount", { count: journey.route.stops.length })}</summary>
          <ol className="stop-list">
            {journey.route.stops.map((stop) => (
              <li key={stop.sequenceNumber}>
                <span className="stop-dot" aria-hidden="true" />
                <span>
                  <strong>{stop.stopName}</strong>
                  <span className="muted">
                    {" "}
                    · {stop.city}, {stop.country}
                  </span>
                </span>
                <span className="muted stop-time">
                  {fmt.time(stop.departureTime ?? stop.arrivalTime)}
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </Card>
  );
}
