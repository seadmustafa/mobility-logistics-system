import clsx from "clsx";
import type { UseQueryResult } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { Card } from "@admin/components/ui/Card";
import { PATHS } from "@admin/constants/routes";
import { useLocale } from "@admin/hooks/useLocale";
import type { Journey, Page } from "@admin/types/api";
import { useRouteNames } from "./dashboardQueries";

/** Seats left at which a departure counts as nearly full (17-seat shuttles). */
const FEW_SEATS = 4;

/**
 * Departure rows (DESIGN.md §6): the time is the anchor, then the day, the places and the seats left.
 * Each row opens the departure with its passenger list.
 */
export function DeparturesCard({
  title,
  query,
  empty,
  limit = 6,
  hideCancelled = true,
}: {
  title: string;
  query: UseQueryResult<Page<Journey>>;
  empty: string;
  limit?: number;
  /** Cancelled departures stay on the Journeys page; the dashboard lists the ones that run. */
  hideCancelled?: boolean;
}) {
  const { t } = useTranslation("dashboard");
  const fmt = useLocale();
  const names = useRouteNames();

  return (
    <Card title={title} padded={false} className="dash-section">
      <QueryState
        query={query}
        isEmpty={(d) => d.items.every((j) => hideCancelled && j.status === "CANCELLED")}
        empty={<EmptyState title={empty} />}
      >
        {(data) => (
          <ul className="dep-list">
            {data.items
              .filter((j) => !hideCancelled || j.status !== "CANCELLED")
              .slice(0, limit)
              .map((j) => {
                const cancelled = j.status === "CANCELLED";
                const left = j.availableSeats;
                return (
                  <li key={j.id}>
                    <Link
                      to={PATHS.journey(j.id)}
                      className={clsx("dep-row", cancelled && "dep-cancelled")}
                    >
                      <span className="dep-time num">{fmt.time(j.departureTime)}</span>
                      <span className="dep-main">
                        <span className="dep-route">{names[j.routeCode] ?? j.routeCode}</span>
                        <span className="muted small">
                          {fmt.date(j.departureTime)} · {j.busRegistrationNumber}
                        </span>
                      </span>
                      <span
                        className={clsx(
                          "dep-seats",
                          left === 0 && "dep-full",
                          left > 0 && left <= FEW_SEATS && "dep-few",
                        )}
                      >
                        {cancelled
                          ? t("departures.cancelled")
                          : left === 0
                            ? t("departures.full")
                            : t("departures.free", { count: left })}
                      </span>
                    </Link>
                  </li>
                );
              })}
          </ul>
        )}
      </QueryState>
    </Card>
  );
}
