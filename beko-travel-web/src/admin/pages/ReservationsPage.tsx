import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { PageHeader } from "@admin/components/common/PageHeader";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { DatePicker, Input } from "@admin/components/ui/Input";
import { Pagination } from "@admin/components/ui/Pagination";
import { Select } from "@admin/components/ui/Select";
import { Table, type Column } from "@admin/components/ui/Table";
import { Tabs } from "@admin/components/ui/Tabs";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";
import { ReservationCard } from "@admin/features/reservations/ReservationCard";
import { toReservationCard, tripEnds } from "@admin/features/reservations/mappers";
import { useReservations } from "@admin/features/reservations/queries";
import { useDebouncedValue } from "@admin/hooks/useDebouncedValue";
import { useLocale } from "@admin/hooks/useLocale";
import type { ReservationStatus, ReservationSummary } from "@admin/types/api";

type CustomerTab = "upcoming" | "past" | "cancelled";
const TAB_STATUS: Record<CustomerTab, ReservationStatus> = {
  upcoming: "CONFIRMED",
  past: "COMPLETED",
  cancelled: "CANCELLED",
};
const TAB_SORT: Record<CustomerTab, string> = {
  upcoming: "departureTime,asc",
  past: "departureTime,desc",
  cancelled: "createdAt,desc",
};

function CustomerReservations() {
  const { t } = useTranslation("reservations");
  const [tab, setTab] = useState<CustomerTab>("upcoming");
  const [page, setPage] = useState(0);
  const query = useReservations({ status: TAB_STATUS[tab], sort: TAB_SORT[tab], page, size: 10 });

  return (
    <Tabs
      label={t("title")}
      value={tab}
      onChange={(k) => {
        setTab(k);
        setPage(0);
      }}
      items={[
        { key: "upcoming", label: t("tabs.upcoming") },
        { key: "past", label: t("tabs.past") },
        { key: "cancelled", label: t("tabs.cancelled") },
      ]}
    >
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={
          <EmptyState
            title={t(`empty.${tab}`)}
            action={
              <Link to={PATHS.journeys} className="btn btn-primary btn-md">
                {t("searchJourneys")}
              </Link>
            }
          />
        }
      >
        {(data) => (
          <div className="stack">
            {data.items.map((r) => (
              <ReservationCard key={r.id} reservation={toReservationCard(r)} />
            ))}
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              onChange={setPage}
            />
          </div>
        )}
      </QueryState>
    </Tabs>
  );
}

const STATUSES: ReservationStatus[] = [
  "PENDING",
  "CONFIRMED",
  "EXPIRED",
  "COMPLETED",
  "NO_SHOW",
  "CANCELLED",
];

function isStatus(value: string | null): value is ReservationStatus {
  return !!value && (STATUSES as string[]).includes(value);
}

function StaffReservations() {
  const { t } = useTranslation(["reservations", "common"]);
  const fmt = useLocale();
  // ?status=PENDING (e.g. from the dashboard's "waiting for confirmation" card)
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get("status");
  const [status, setStatus] = useState<ReservationStatus | "">(
    isStatus(initialStatus) ? initialStatus : "",
  );
  const [date, setDate] = useState("");
  const [number, setNumber] = useState("");
  const [page, setPage] = useState(0);
  const debouncedNumber = useDebouncedValue(number.trim());
  const query = useReservations({
    status: status || undefined,
    date: date || undefined,
    reservationNumber: debouncedNumber || undefined,
    page,
    size: 20,
  });

  const columns: Column<ReservationSummary>[] = [
    {
      key: "number",
      header: t("number"),
      render: (r) => <span className="mono">{r.reservationNumber}</span>,
    },
    {
      key: "route",
      header: t("journey"),
      render: (r) => {
        const trip = tripEnds(r);
        return <RouteLabel origin={trip.origin} destination={trip.destination} />;
      },
    },
    {
      key: "customer",
      header: t("customer"),
      render: (r) =>
        r.contact?.name ? (
          <>
            {r.contact.name}
            <span className="cell-sub">
              {t(`source.${r.source}`)} · {r.contact.phone}
            </span>
          </>
        ) : (
          <span className="muted">{t(`source.${r.source}`)}</span>
        ),
      hideOnMobile: true,
    },
    {
      key: "departure",
      header: t("departure"),
      render: (r) => fmt.dateTime(r.journey.departureTime),
    },
    {
      key: "status",
      header: t("common:labels.status"),
      render: (r) => (
        <>
          <StatusBadge status={r.status} />
          {r.status === "PENDING" && r.expiresAt && (
            <span className="cell-sub">{t("hold.until", { time: fmt.dateTime(r.expiresAt) })}</span>
          )}
        </>
      ),
    },
    {
      key: "total",
      header: t("total"),
      render: (r) => fmt.currency(r.totalAmount, r.currency),
      align: "right",
    },
    {
      key: "created",
      header: t("created"),
      render: (r) => fmt.dateTime(r.createdAt),
      hideOnMobile: true,
    },
    {
      key: "actions",
      header: t("common:labels.actions"),
      render: (r) => (
        <Link to={PATHS.reservation(r.id)} className="btn btn-ghost btn-sm">
          {t("common:actions.view")}
        </Link>
      ),
    },
  ];

  return (
    <div className="stack">
      <div className="filters">
        <Input
          id="resNumber"
          label={t("number")}
          placeholder="RES-…"
          value={number}
          onChange={(e) => {
            setNumber(e.target.value);
            setPage(0);
          }}
        />
        <Select
          id="resStatus"
          label={t("common:labels.status")}
          value={status}
          placeholder={t("common:labels.all")}
          options={STATUSES.map((s) => ({ value: s, label: t(`common:status.${s}`) }))}
          onChange={(e) => {
            setStatus(e.target.value as ReservationStatus | "");
            setPage(0);
          }}
        />
        <DatePicker
          id="resDate"
          label={t("travelDate")}
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setPage(0);
          }}
        />
      </div>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={<EmptyState title={t("empty.staff")} />}
      >
        {(data) => (
          <>
            <Table columns={columns} rows={data.items} rowKey={(r) => r.id} caption={t("title")} />
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              onChange={setPage}
            />
          </>
        )}
      </QueryState>
    </div>
  );
}

export default function ReservationsPage() {
  const { t } = useTranslation("reservations");
  const { hasRole } = useAuth();
  const staff = hasRole("ADMIN", "STORE_MANAGER");
  return (
    <div className="stack">
      <PageHeader
        title={staff ? t("titleStaff") : t("title")}
        description={staff ? t(hasRole("ADMIN") ? "scopeAll" : "scopeStores") : undefined}
      />
      {staff ? <StaffReservations /> : <CustomerReservations />}
    </div>
  );
}
