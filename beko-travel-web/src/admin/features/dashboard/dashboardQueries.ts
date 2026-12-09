import { useMemo } from "react";
import { useManagedJourneys } from "@admin/features/journeys/queries";
import { useRoutes } from "@admin/features/management/queries";
import { useReservations } from "@admin/features/reservations/queries";
import { todayIso } from "@admin/utils/format";

/** Website holds still waiting for confirmation, soonest departure first (shared by the KPI and the table). */
export function usePendingHolds() {
  return useReservations({ status: "PENDING", size: 50, sort: "departureTime,asc" });
}

/** "2026-12-15" seven days after today (Albania), for "next 7 days" queries. */
export function inDaysIso(days: number): string {
  const d = new Date(`${todayIso()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Scheduled departures in the caller's scope between today and `days` days ahead, soonest first. */
export function useUpcomingDepartures(days: number) {
  return useManagedJourneys({
    from: todayIso(),
    to: inDaysIso(days),
    status: "SCHEDULED",
    sort: "departureTime,asc",
    size: 50,
  });
}

/** Route code → "Durrës → Ventimiglia": places come before codes on the panel. */
export function useRouteNames(): Record<string, string> {
  const routes = useRoutes({ size: 100 });
  return useMemo(() => {
    const names: Record<string, string> = {};
    for (const r of routes.data?.items ?? []) names[r.code] = `${r.origin} → ${r.destination}`;
    return names;
  }, [routes.data]);
}

/** Holds that expire within this many minutes are shown as urgent. */
export const HOLD_URGENT_MINUTES = 60;

export function minutesLeft(expiresAt: string | null, now: Date): number {
  if (!expiresAt) return Number.POSITIVE_INFINITY;
  return Math.max(0, Math.round((new Date(expiresAt).getTime() - now.getTime()) / 60000));
}
