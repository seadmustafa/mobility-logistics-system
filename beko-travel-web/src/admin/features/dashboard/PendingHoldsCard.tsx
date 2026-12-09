import { useTranslation } from "react-i18next";
import { PATHS } from "@admin/constants/routes";
import { KpiCard } from "./KpiCard";
import { HOLD_URGENT_MINUTES, minutesLeft, usePendingHolds } from "./dashboardQueries";

/**
 * Website bookings waiting for WhatsApp confirmation: the first KPI, highlighted while any is waiting.
 * Links to the reservation list filtered to them.
 */
export function PendingHoldsCard() {
  const { t } = useTranslation("dashboard");
  const holds = usePendingHolds();
  const count = holds.data?.totalElements ?? 0;
  const now = new Date();
  const soon = (holds.data?.items ?? []).filter(
    (r) => minutesLeft(r.expiresAt, now) <= HOLD_URGENT_MINUTES,
  ).length;
  return (
    <KpiCard
      to={`${PATHS.reservations}?status=PENDING`}
      linkLabel={t("pendingHoldsLink")}
      label={t("kpi.holds")}
      value={count}
      loading={holds.isPending}
      urgent={count > 0}
      hint={
        count === 0
          ? t("kpi.holdsNone")
          : soon > 0
            ? t("kpi.holdsSoon", { count: soon })
            : t("kpi.holdsLater")
      }
      action={count > 0 ? t("kpi.review") : undefined}
    />
  );
}
