import { useTranslation } from "react-i18next";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { Card } from "@admin/components/ui/Card";
import { useAuth } from "@admin/features/auth/useAuth";
import { useBuses, useStores, useUsers } from "@admin/features/management/queries";
import { useReservationReport, useSeatUtilizationReport } from "@admin/features/reports/queries";
import { useLocale } from "@admin/hooks/useLocale";
import { todayIso } from "@admin/utils/format";
import { DeparturesCard } from "./DeparturesCard";
import { HoldsTable } from "./HoldsTable";
import { KpiCard } from "./KpiCard";
import { PendingHoldsCard } from "./PendingHoldsCard";
import { VisitorsCard } from "./VisitorsCard";
import { useRouteNames, useUpcomingDepartures } from "./dashboardQueries";

/**
 * Admin dashboard, ordered by urgency (DESIGN.md §6): holds waiting first, then today's bookings and the
 * week ahead, then the website and the longer view.
 */
export function AdminDashboard() {
  const { t } = useTranslation("dashboard");
  const fmt = useLocale();
  const { user } = useAuth();
  const today = todayIso();
  const reservations = useReservationReport({ from: today, to: today });
  const week = useUpcomingDepartures(7);
  const utilization = useSeatUtilizationReport({ from: today });
  const users = useUsers({ size: 1 });
  const buses = useBuses({ status: "ACTIVE", size: 1 });
  const stores = useStores({ status: "ACTIVE", size: 1 });
  const names = useRouteNames();

  const confirmedToday =
    reservations.data?.byStatus
      .filter((s) => s.status === "CONFIRMED")
      .reduce((sum, s) => sum + s.reservations, 0) ?? 0;
  const departures = week.data?.items ?? [];
  const next = departures[0];
  const freeSeats = departures.reduce((sum, j) => sum + j.availableSeats, 0);

  return (
    <div className="stack dash">
      <div className="dash-head">
        <h1>{t("welcome", { name: user?.firstName })}</h1>
        <p className="muted small">
          {t("fleetLine", {
            users: users.data?.totalElements ?? 0,
            buses: buses.data?.totalElements ?? 0,
            stores: stores.data?.totalElements ?? 0,
          })}
        </p>
      </div>

      <div className="kpi-grid">
        <PendingHoldsCard />
        <KpiCard
          label={t("kpi.bookingsToday")}
          value={reservations.data?.totalReservations ?? 0}
          loading={reservations.isPending}
          hint={t("kpi.bookingsHint", {
            seats: reservations.data?.totalSeats ?? 0,
            confirmed: confirmedToday,
          })}
        />
        <KpiCard
          label={t("kpi.departures7")}
          value={week.data?.totalElements ?? 0}
          loading={week.isPending}
          hint={
            next
              ? t("kpi.nextDeparture", {
                  when: `${fmt.date(next.departureTime)}, ${fmt.time(next.departureTime)}`,
                })
              : t("kpi.noDeparture")
          }
        />
        <KpiCard
          label={t("kpi.freeSeats7")}
          value={freeSeats}
          loading={week.isPending}
          hint={t("kpi.freeSeatsHint", { count: departures.length })}
        />
      </div>

      <HoldsTable />

      <div className="dash-two">
        <DeparturesCard title={t("departures.title")} query={week} empty={t("departures.empty")} />
        <Card title={t("upcomingUtilization")} className="dash-section">
          <QueryState
            query={utilization}
            isEmpty={(d) => d.length === 0}
            empty={<EmptyState title={t("noData")} />}
          >
            {(rows) => (
              <ul className="bar-list">
                {rows.map((r) => {
                  const label = names[r.routeCode] ?? r.routeName;
                  return (
                    <li key={r.routeId}>
                      <div className="row-between small">
                        <span>
                          <strong>{label}</strong> <span className="muted">{r.routeCode}</span>
                        </span>
                        <span className="num">{fmt.percent(r.utilizationPercent)}</span>
                      </div>
                      <div
                        className="bar"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={r.utilizationPercent}
                        aria-label={label}
                      >
                        <span style={{ width: `${Math.min(100, r.utilizationPercent)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </QueryState>
        </Card>
      </div>

      <VisitorsCard />
    </div>
  );
}
