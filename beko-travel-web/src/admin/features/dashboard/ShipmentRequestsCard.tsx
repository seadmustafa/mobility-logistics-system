import { useTranslation } from "react-i18next";
import { PATHS } from "@admin/constants/routes";
import { useShipments } from "@admin/features/shipments/queries";
import { KpiCard } from "./KpiCard";

/** Website shipment requests waiting for the office; links to them. */
export function ShipmentRequestsCard() {
  const { t } = useTranslation("dashboard");
  const requests = useShipments({ status: "REQUESTED", size: 1 });
  const count = requests.data?.totalElements ?? 0;
  return (
    <KpiCard
      to={`${PATHS.shipments}?status=REQUESTED`}
      linkLabel={t("kpi.shipmentsLink")}
      label={t("kpi.shipments")}
      value={count}
      loading={requests.isPending}
      urgent={count > 0}
      hint={count === 0 ? t("kpi.shipmentsNone") : undefined}
      action={count > 0 ? t("kpi.review") : undefined}
    />
  );
}
