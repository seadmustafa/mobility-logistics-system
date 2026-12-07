import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { Pagination } from "@admin/components/ui/Pagination";
import { Table, type Column } from "@admin/components/ui/Table";
import { StatCard } from "@admin/features/dashboard/StatCard";
import { useLocale } from "@admin/hooks/useLocale";
import type {
  CurrencyAmount,
  JourneyReportRow,
  ReportFilter,
  ReservationReport,
  SeatUtilizationRow,
  StoreReportRow,
} from "@admin/types/api";
import {
  useJourneyReport,
  useReservationReport,
  useSeatUtilizationReport,
  useStoreReport,
} from "./queries";

function Money({ amounts }: { amounts: CurrencyAmount[] }) {
  const fmt = useLocale();
  if (amounts.length === 0) return <>—</>;
  return <>{amounts.map((a) => fmt.currency(a.amount, a.currency)).join(" · ")}</>;
}

function UtilizationBar({ value }: { value: number }) {
  const fmt = useLocale();
  return (
    <span className="inline-bar">
      <span className="bar" aria-hidden="true">
        <span style={{ width: `${Math.min(100, value)}%` }} />
      </span>
      {fmt.percent(value)}
    </span>
  );
}

export function ReservationsReportView({ filter }: { filter: ReportFilter }) {
  const { t } = useTranslation(["reports", "common"]);
  const fmt = useLocale();
  const query = useReservationReport(filter);
  const columns: Column<ReservationReport["byStatus"][number]>[] = [
    {
      key: "status",
      header: t("common:labels.status"),
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "reservations",
      header: t("reservations"),
      render: (r) => fmt.number(r.reservations),
      align: "right",
    },
    { key: "seats", header: t("seats"), render: (r) => fmt.number(r.seats), align: "right" },
    {
      key: "amount",
      header: t("amount"),
      render: (r) => fmt.currency(r.amount, r.currency),
      align: "right",
    },
  ];
  return (
    <QueryState query={query}>
      {(data) => (
        <div className="stack">
          <div className="grid">
            <StatCard label={t("totalReservations")} value={fmt.number(data.totalReservations)} />
            <StatCard label={t("seatsSold")} value={fmt.number(data.totalSeats)} />
            <StatCard label={t("revenue")} value={<Money amounts={data.revenue} />} />
          </div>
          {data.byStatus.length === 0 ? (
            <EmptyState title={t("noData")} />
          ) : (
            <Table
              columns={columns}
              rows={data.byStatus}
              rowKey={(r) => `${r.status}-${r.currency}`}
              caption={t("tabs.reservations")}
            />
          )}
        </div>
      )}
    </QueryState>
  );
}

export function JourneysReportView({ filter }: { filter: ReportFilter }) {
  const { t } = useTranslation(["reports", "common"]);
  const fmt = useLocale();
  const [page, setPage] = useState(0);
  const query = useJourneyReport({ ...filter, page, size: 20 });
  const columns: Column<JourneyReportRow>[] = [
    { key: "departure", header: t("departure"), render: (r) => fmt.dateTime(r.departureTime) },
    { key: "route", header: t("route"), render: (r) => <strong>{r.routeCode}</strong> },
    { key: "store", header: t("store"), render: (r) => r.storeCode, hideOnMobile: true },
    {
      key: "status",
      header: t("common:labels.status"),
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "sold",
      header: t("seatsSold"),
      render: (r) => `${r.seatsSold} / ${r.capacity}`,
      align: "right",
    },
    {
      key: "util",
      header: t("utilization"),
      render: (r) => <UtilizationBar value={r.utilizationPercent} />,
    },
    {
      key: "revenue",
      header: t("revenue"),
      render: (r) => fmt.currency(r.revenue, r.currency),
      align: "right",
    },
  ];
  return (
    <QueryState
      query={query}
      isEmpty={(d) => d.items.length === 0}
      empty={<EmptyState title={t("noData")} />}
    >
      {(data) => (
        <>
          <Table
            columns={columns}
            rows={data.items}
            rowKey={(r) => r.journeyId}
            caption={t("tabs.journeys")}
          />
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            onChange={setPage}
          />
        </>
      )}
    </QueryState>
  );
}

export function SeatUtilizationReportView({ filter }: { filter: ReportFilter }) {
  const { t } = useTranslation("reports");
  const fmt = useLocale();
  const query = useSeatUtilizationReport(filter);
  const columns: Column<SeatUtilizationRow>[] = [
    {
      key: "route",
      header: t("route"),
      render: (r) => (
        <>
          <strong>{r.routeCode}</strong> <span className="muted">{r.routeName}</span>
        </>
      ),
    },
    {
      key: "journeys",
      header: t("journeys"),
      render: (r) => fmt.number(r.journeys),
      align: "right",
    },
    {
      key: "capacity",
      header: t("capacity"),
      render: (r) => fmt.number(r.capacity),
      align: "right",
    },
    { key: "sold", header: t("seatsSold"), render: (r) => fmt.number(r.seatsSold), align: "right" },
    {
      key: "util",
      header: t("utilization"),
      render: (r) => <UtilizationBar value={r.utilizationPercent} />,
    },
  ];
  return (
    <QueryState
      query={query}
      isEmpty={(d) => d.length === 0}
      empty={<EmptyState title={t("noData")} />}
    >
      {(rows) => (
        <Table
          columns={columns}
          rows={rows}
          rowKey={(r) => r.routeId}
          caption={t("tabs.utilization")}
        />
      )}
    </QueryState>
  );
}

export function StoreReportView({ filter }: { filter: ReportFilter }) {
  const { t } = useTranslation("reports");
  const fmt = useLocale();
  const query = useStoreReport(filter);
  const columns: Column<StoreReportRow>[] = [
    {
      key: "store",
      header: t("store"),
      render: (r) => (
        <>
          <strong>{r.storeCode}</strong> <span className="muted">{r.storeName}</span>
        </>
      ),
    },
    {
      key: "journeys",
      header: t("journeys"),
      render: (r) => fmt.number(r.journeys),
      align: "right",
    },
    {
      key: "reservations",
      header: t("reservations"),
      render: (r) => fmt.number(r.reservations),
      align: "right",
    },
    {
      key: "cancelled",
      header: t("cancelled"),
      render: (r) => fmt.number(r.cancelledReservations),
      align: "right",
    },
    { key: "sold", header: t("seatsSold"), render: (r) => fmt.number(r.seatsSold), align: "right" },
    {
      key: "checkins",
      header: t("checkIns"),
      render: (r) => fmt.number(r.checkIns),
      align: "right",
    },
    {
      key: "revenue",
      header: t("revenue"),
      render: (r) => <Money amounts={r.revenue} />,
      align: "right",
    },
  ];
  return (
    <QueryState
      query={query}
      isEmpty={(d) => d.length === 0}
      empty={<EmptyState title={t("noData")} />}
    >
      {(rows) => (
        <Table columns={columns} rows={rows} rowKey={(r) => r.storeId} caption={t("tabs.stores")} />
      )}
    </QueryState>
  );
}
