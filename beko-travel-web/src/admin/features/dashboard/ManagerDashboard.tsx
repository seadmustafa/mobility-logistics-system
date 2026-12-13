import { useTranslation } from "react-i18next";
import { useAuth } from "@admin/features/auth/useAuth";
import { useManagedJourneys } from "@admin/features/journeys/queries";
import { useStoreReport } from "@admin/features/reports/queries";
import { useLocale } from "@admin/hooks/useLocale";
import { todayIso } from "@admin/utils/format";
import { DeparturesCard } from "./DeparturesCard";
import { HoldsTable } from "./HoldsTable";
import { KpiCard } from "./KpiCard";
import { PendingHoldsCard } from "./PendingHoldsCard";
import { QuickActions } from "./QuickActions";
import { ShipmentRequestsCard } from "./ShipmentRequestsCard";
import { useUpcomingDepartures } from "./dashboardQueries";

/** Office dashboard: the everyday actions, what waits for the office, today's departures and passengers. */
export function ManagerDashboard() {
  const { t } = useTranslation("dashboard");
  const fmt = useLocale();
  const { user } = useAuth();
  const today = todayIso();
  const journeys = useManagedJourneys({
    from: today,
    to: today,
    sort: "departureTime,asc",
    size: 50,
  });
  const report = useStoreReport({ from: today, to: today });
  const week = useUpcomingDepartures(7);

  const totals = (report.data ?? []).reduce(
    (acc, r) => ({ passengers: acc.passengers + r.seatsSold, checkIns: acc.checkIns + r.checkIns }),
    { passengers: 0, checkIns: 0 },
  );
  const todays = (journeys.data?.items ?? []).filter((j) => j.status !== "CANCELLED");
  const next = todays.find((j) => new Date(j.departureTime) > new Date()) ?? todays[0];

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
          label={t("todaysJourneys")}
          value={todays.length}
          loading={journeys.isPending}
          hint={
            next
              ? t("kpi.nextDeparture", { when: fmt.time(next.departureTime) })
              : t("kpi.noDeparture")
          }
        />
        <KpiCard
          label={t("passengers")}
          value={totals.passengers}
          loading={report.isPending}
          hint={t("kpi.passengersHint", { checkedIn: totals.checkIns })}
        />
      </div>
      <HoldsTable />
      {todays.length > 0 ? (
        <DeparturesCard
          title={t("todaysJourneys")}
          query={journeys}
          empty={t("noJourneysToday")}
          limit={10}
        />
      ) : (
        <DeparturesCard
          title={t("departures.title")}
          query={week}
          empty={t("departures.empty")}
          limit={6}
        />
      )}
    </div>
  );
}
