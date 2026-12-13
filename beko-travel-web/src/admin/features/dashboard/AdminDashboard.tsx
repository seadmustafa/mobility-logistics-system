import { useTranslation } from "react-i18next";
import { useAuth } from "@admin/features/auth/useAuth";
import { useReservationReport } from "@admin/features/reports/queries";
import { useLocale } from "@admin/hooks/useLocale";
import { todayIso } from "@admin/utils/format";
import { DeparturesCard } from "./DeparturesCard";
import { HoldsTable } from "./HoldsTable";
import { KpiCard } from "./KpiCard";
import { PendingHoldsCard } from "./PendingHoldsCard";
import { QuickActions } from "./QuickActions";
import { ShipmentRequestsCard } from "./ShipmentRequestsCard";
import { useUpcomingDepartures } from "./dashboardQueries";

/**
 * Admin dashboard, kept to what needs doing: the everyday actions, what waits for the office (website
 * bookings and shipment requests), today's bookings and the next departures. Figures and website visitors
 * are in Reports.
 */
export function AdminDashboard() {
  const { t } = useTranslation("dashboard");
  const fmt = useLocale();
  const { user } = useAuth();
  const today = todayIso();
  const reservations = useReservationReport({ from: today, to: today });
  const week = useUpcomingDepartures(7);
  const next = week.data?.items[0];

  return (
    <div className="stack dash">
      <div className="dash-head">
        <h1>{t("welcome", { name: user?.firstName })}</h1>
      </div>
      <QuickActions />
      <div className="kpi-grid">
        <PendingHoldsCard />
        <ShipmentRequestsCard />
        <KpiCard
          label={t("kpi.bookingsToday")}
          value={reservations.data?.totalReservations ?? 0}
          loading={reservations.isPending}
          hint={t("kpi.bookingsHint", {
            seats: reservations.data?.totalSeats ?? 0,
            confirmed:
              reservations.data?.byStatus
                .filter((s) => s.status === "CONFIRMED")
                .reduce((sum, s) => sum + s.reservations, 0) ?? 0,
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
      </div>
      <HoldsTable />
      <DeparturesCard
        title={t("departures.title")}
        query={week}
        empty={t("departures.empty")}
        limit={6}
      />
    </div>
  );
}
