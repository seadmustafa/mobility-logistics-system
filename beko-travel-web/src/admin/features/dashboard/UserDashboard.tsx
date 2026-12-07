import { useState } from "react";
import { CalendarCheck, CalendarX, Search, Ticket, TicketCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { Card } from "@admin/components/ui/Card";
import { Skeleton } from "@admin/components/ui/Skeleton";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";
import { useReservation, useReservations } from "@admin/features/reservations/queries";
import { useLocale } from "@admin/hooks/useLocale";
import { StatCard } from "./StatCard";

function UpcomingTrip({ id }: { id: string }) {
  const { t } = useTranslation("dashboard");
  const fmt = useLocale();
  const query = useReservation(id);
  if (query.isPending) return <Skeleton height={120} radius={12} />;
  if (query.isError || !query.data) return null;
  const r = query.data;
  return (
    <div className="upcoming-trip">
      <RouteLabel origin={r.journey.origin} destination={r.journey.destination} strong />
      <p>{fmt.longDate(r.journey.departureTime)}</p>
      <p className="upcoming-time">{fmt.time(r.journey.departureTime)}</p>
      <p className="muted">
        {t("seats", { seats: r.passengers.map((p) => p.seatNumber).join(", ") })}
      </p>
      <Link to={`${PATHS.reservation(r.id)}#ticket`} className="btn btn-primary btn-md">
        {t("viewTicket")}
      </Link>
    </div>
  );
}

export function UserDashboard() {
  const { t } = useTranslation("dashboard");
  const { user } = useAuth();
  const confirmed = useReservations({ status: "CONFIRMED", sort: "departureTime,asc", size: 50 });
  const completed = useReservations({ status: "COMPLETED", size: 1 });
  const cancelled = useReservations({ status: "CANCELLED", size: 1 });

  const [now] = useState(() => Date.now());
  const upcoming = (confirmed.data?.items ?? []).filter(
    (r) => new Date(r.journey.departureTime).getTime() > now,
  );
  const next = upcoming[0];

  return (
    <div className="stack">
      <h1>{t("welcome", { name: user?.firstName })}</h1>
      <div className="grid">
        <StatCard
          label={t("upcomingTrips")}
          value={upcoming.length}
          icon={<Ticket size={20} />}
          loading={confirmed.isPending}
        />
        <StatCard
          label={t("completedTrips")}
          value={completed.data?.totalElements ?? 0}
          icon={<CalendarCheck size={20} />}
          loading={completed.isPending}
        />
        <StatCard
          label={t("cancelledTrips")}
          value={cancelled.data?.totalElements ?? 0}
          icon={<CalendarX size={20} />}
          loading={cancelled.isPending}
        />
      </div>
      <div className="grid-2">
        <Card title={t("upcomingTrip")}>
          {confirmed.isPending ? (
            <Skeleton height={120} radius={12} />
          ) : next ? (
            <UpcomingTrip id={next.id} />
          ) : (
            <EmptyState
              title={t("noUpcomingTrip")}
              action={
                <Link to={PATHS.journeys} className="btn btn-primary btn-md">
                  {t("searchJourney")}
                </Link>
              }
            />
          )}
        </Card>
        <Card title={t("quickActions")}>
          <div className="stack-sm">
            <Link to={PATHS.journeys} className="btn btn-secondary btn-md">
              <Search size={16} aria-hidden="true" /> {t("searchJourney")}
            </Link>
            <Link to={PATHS.reservations} className="btn btn-secondary btn-md">
              <TicketCheck size={16} aria-hidden="true" /> {t("myReservations")}
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
