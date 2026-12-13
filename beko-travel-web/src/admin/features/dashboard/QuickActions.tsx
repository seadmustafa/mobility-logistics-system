import { Package, ScanLine, Ticket } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { PATHS } from "@admin/constants/routes";

/** The three things the office does all day, one click away. */
export function QuickActions() {
  const { t } = useTranslation("dashboard");
  const actions = [
    { to: PATHS.journeys, icon: Ticket, label: t("quick.sell"), hint: t("quick.sellHint") },
    {
      to: `${PATHS.shipments}?new=1`,
      icon: Package,
      label: t("quick.shipment"),
      hint: t("quick.shipmentHint"),
    },
    { to: PATHS.checkIn, icon: ScanLine, label: t("quick.checkIn"), hint: t("quick.checkInHint") },
  ];
  return (
    <nav className="quick-actions" aria-label={t("quick.label")}>
      {actions.map(({ to, icon: Icon, label, hint }) => (
        <Link key={to} to={to} className="quick-action">
          <span className="quick-action-icon" aria-hidden="true">
            <Icon size={20} />
          </span>
          <span>
            <strong>{label}</strong>
            <span className="quick-action-hint">{hint}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
