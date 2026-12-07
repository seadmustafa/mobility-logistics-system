import { Bus, CalendarClock, Store, Ticket, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card } from "@admin/components/ui/Card";
import { QueryState } from "@admin/components/feedback/QueryState";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { useAuth } from "@admin/features/auth/useAuth";
import { useManagedJourneys } from "@admin/features/journeys/queries";
import { useBuses, useStores, useUsers } from "@admin/features/management/queries";
import { useReservationReport, useSeatUtilizationReport } from "@admin/features/reports/queries";
import { useLocale } from "@admin/hooks/useLocale";
import { todayIso } from "@admin/utils/format";
import { PendingHoldsCard } from "./PendingHoldsCard";
import { StatCard } from "./StatCard";
import { VisitorsCard } from "./VisitorsCard";

export function AdminDashboard() {
  const { t } = useTranslation("dashboard");
  const fmt = useLocale();
  const { user } = useAuth();
  const today = todayIso();
  const users = useUsers({ size: 1 });
  const reservations = useReservationReport({ from: today, to: today });
  const upcoming = useManagedJourneys({ from: today, status: "SCHEDULED", size: 1 });
  const buses = useBuses({ size: 1 });
  const stores = useStores({ status: "ACTIVE", size: 1 });
  const utilization = useSeatUtilizationReport({ from: today });

  return (
    <div className="stack">
      <h1>{t("welcome", { name: user?.firstName })}</h1>
      <div className="grid">
        <PendingHoldsCard />
        <StatCard
          label={t("totalUsers")}
          value={users.data?.totalElements ?? 0}
          icon={<Users size={20} />}
          loading={users.isPending}
        />
        <StatCard
          label={t("todaysReservations")}
          value={reservations.data?.totalReservations ?? 0}
          icon={<Ticket size={20} />}
          loading={reservations.isPending}
        />
        <StatCard
          label={t("upcomingJourneys")}
          value={upcoming.data?.totalElements ?? 0}
          icon={<CalendarClock size={20} />}
          loading={upcoming.isPending}
        />
        <StatCard
          label={t("totalBuses")}
          value={buses.data?.totalElements ?? 0}
          icon={<Bus size={20} />}
          loading={buses.isPending}
        />
        <StatCard
          label={t("activeStores")}
          value={stores.data?.totalElements ?? 0}
          icon={<Store size={20} />}
          loading={stores.isPending}
        />
      </div>
      <VisitorsCard />
      <Card title={t("upcomingUtilization")}>
        <QueryState
          query={utilization}
          isEmpty={(d) => d.length === 0}
          empty={<EmptyState title={t("noData")} />}
        >
          {(rows) => (
            <ul className="bar-list">
              {rows.map((r) => (
                <li key={r.routeId}>
                  <div className="row-between small">
                    <span>
                      <strong>{r.routeCode}</strong> {r.routeName}
                    </span>
                    <span>{fmt.percent(r.utilizationPercent)}</span>
                  </div>
                  <div
                    className="bar"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={r.utilizationPercent}
                    aria-label={r.routeCode}
                  >
                    <span style={{ width: `${Math.min(100, r.utilizationPercent)}%` }} />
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
