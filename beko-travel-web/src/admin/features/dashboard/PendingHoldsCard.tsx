import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { PATHS } from "@admin/constants/routes";
import { useReservations } from "@admin/features/reservations/queries";
import { StatCard } from "./StatCard";

/** Website bookings waiting for WhatsApp confirmation; links to the filtered reservation list. */
export function PendingHoldsCard() {
  const { t } = useTranslation("dashboard");
  const holds = useReservations({ status: "PENDING", size: 1 });
  return (
    <Link
      to={`${PATHS.reservations}?status=PENDING`}
      className="stat-link"
      aria-label={t("pendingHoldsLink")}
    >
      <StatCard
        label={t("pendingHolds")}
        value={holds.data?.totalElements ?? 0}
        icon={<Clock size={20} />}
        loading={holds.isPending}
      />
    </Link>
  );
}
