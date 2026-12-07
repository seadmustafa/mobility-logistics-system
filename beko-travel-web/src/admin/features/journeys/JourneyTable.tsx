import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { Table, type Column } from "@admin/components/ui/Table";
import { PATHS } from "@admin/constants/routes";
import { useLocale } from "@admin/hooks/useLocale";
import type { Journey } from "@admin/types/api";

interface Props {
  journeys: Journey[];
  actions?: (journey: Journey) => ReactNode;
}

export function JourneyTable({ journeys, actions }: Props) {
  const { t } = useTranslation(["journeys", "common"]);
  const fmt = useLocale();
  const columns: Column<Journey>[] = [
    { key: "route", header: t("route"), render: (j) => <strong>{j.routeCode}</strong> },
    { key: "bus", header: t("bus"), render: (j) => j.busRegistrationNumber },
    { key: "departure", header: t("departure"), render: (j) => fmt.dateTime(j.departureTime) },
    {
      key: "arrival",
      header: t("arrival"),
      render: (j) => fmt.dateTime(j.arrivalTime),
      hideOnMobile: true,
    },
    { key: "store", header: t("store"), render: (j) => j.storeCode },
    {
      key: "status",
      header: t("common:labels.status"),
      render: (j) => <StatusBadge status={j.status} />,
    },
    {
      key: "seats",
      header: t("availableShort"),
      render: (j) => fmt.number(j.availableSeats),
      align: "right",
    },
    {
      key: "actions",
      header: t("common:labels.actions"),
      render: (j) => (
        <div className="row">
          <Link to={PATHS.journey(j.id)} className="btn btn-ghost btn-sm">
            {t("common:actions.view")}
          </Link>
          {actions?.(j)}
        </div>
      ),
    },
  ];
  return (
    <Table columns={columns} rows={journeys} rowKey={(j) => j.id} caption={t("journeysTable")} />
  );
}
