import { Armchair, Bus, CalendarX, ScanLine, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { Card } from "@admin/components/ui/Card";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";
import { useManagedJourneys } from "@admin/features/journeys/queries";
import { useStoreReport } from "@admin/features/reports/queries";
import { useLocale } from "@admin/hooks/useLocale";
import { todayIso } from "@admin/utils/format";
import { PendingHoldsCard } from "./PendingHoldsCard";
import { StatCard } from "./StatCard";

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

  const totals = (report.data ?? []).reduce(
    (acc, r) => ({
      passengers: acc.passengers + r.seatsSold,
      checkIns: acc.checkIns + r.checkIns,
      cancelled: acc.cancelled + r.cancelledReservations,
    }),
    { passengers: 0, checkIns: 0, cancelled: 0 },
  );
  const available = (journeys.data?.items ?? [])
    .filter((j) => j.status !== "CANCELLED")
    .reduce((sum, j) => sum + j.availableSeats, 0);

  return (
    <div className="stack">
      <h1>{t("welcome", { name: user?.firstName })}</h1>
      <div className="grid">
        <PendingHoldsCard />
        <StatCard
          label={t("todaysJourneys")}
          value={journeys.data?.totalElements ?? 0}
          icon={<Bus size={20} />}
          loading={journeys.isPending}
        />
        <StatCard
          label={t("passengers")}
          value={totals.passengers}
          icon={<Users size={20} />}
          loading={report.isPending}
        />
        <StatCard
          label={t("checkedIn")}
          value={totals.checkIns}
          icon={<ScanLine size={20} />}
          loading={report.isPending}
        />
        <StatCard
          label={t("availableSeats")}
          value={available}
          icon={<Armchair size={20} />}
          loading={journeys.isPending}
        />
        <StatCard
          label={t("cancelledReservations")}
          value={totals.cancelled}
          icon={<CalendarX size={20} />}
          loading={report.isPending}
        />
      </div>
      <Card title={t("todaysJourneys")}>
        <QueryState
          query={journeys}
          isEmpty={(d) => d.items.length === 0}
          empty={<EmptyState title={t("noJourneysToday")} />}
        >
          {(data) => (
            <ul className="list-rows">
              {data.items.map((j) => (
                <li key={j.id} className="list-row">
                  <div>
                    <p>
                      <strong>{fmt.time(j.departureTime)}</strong> {j.routeCode}
                    </p>
                    <p className="muted small">
                      {j.busRegistrationNumber} · {t("availableCount", { count: j.availableSeats })}
                    </p>
                  </div>
                  <div className="row">
                    <StatusBadge status={j.status} />
                    <Link to={PATHS.journey(j.id)} className="btn btn-secondary btn-sm">
                      {t("view")}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </Card>
    </div>
  );
}
