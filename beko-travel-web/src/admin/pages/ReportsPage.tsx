import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@admin/components/common/PageHeader";
import { Tabs } from "@admin/components/ui/Tabs";
import { useAuth } from "@admin/features/auth/useAuth";
import { VisitorsCard } from "@admin/features/dashboard/VisitorsCard";
import { ReportFilters } from "@admin/features/reports/ReportFilters";
import {
  JourneysReportView,
  ReservationsReportView,
  SeatUtilizationReportView,
  StoreReportView,
} from "@admin/features/reports/ReportViews";
import type { JourneyStatus, ReportFilter, ReservationStatus } from "@admin/types/api";

type ReportTab = "reservations" | "journeys" | "utilization" | "stores" | "visitors";
const RESERVATION_STATUSES: ReservationStatus[] = [
  "CONFIRMED",
  "PENDING",
  "COMPLETED",
  "NO_SHOW",
  "CANCELLED",
];
const JOURNEY_STATUSES: JourneyStatus[] = [
  "SCHEDULED",
  "BOARDING",
  "DEPARTED",
  "COMPLETED",
  "CANCELLED",
];

function monthStart(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

export default function ReportsPage() {
  const { t } = useTranslation(["reports", "common"]);
  const { hasRole } = useAuth();
  const isAdmin = hasRole("ADMIN");
  const [tab, setTab] = useState<ReportTab>(isAdmin ? "reservations" : "stores");
  const [filter, setFilter] = useState<ReportFilter>({ from: monthStart() });

  // Store managers only have the store report; system-wide reports are ADMIN-only on the backend.
  const tabs: { key: ReportTab; label: string }[] = isAdmin
    ? [
        { key: "reservations", label: t("tabs.reservations") },
        { key: "journeys", label: t("tabs.journeys") },
        { key: "utilization", label: t("tabs.utilization") },
        { key: "stores", label: t("tabs.stores") },
        { key: "visitors", label: t("tabs.visitors") },
      ]
    : [{ key: "stores", label: t("tabs.stores") }];

  const statusOptions =
    tab === "reservations"
      ? RESERVATION_STATUSES.map((s) => ({ value: s, label: t(`common:status.${s}`) }))
      : tab === "journeys"
        ? JOURNEY_STATUSES.map((s) => ({ value: s, label: t(`common:status.${s}`) }))
        : undefined;

  return (
    <div className="stack">
      <PageHeader
        title={t("title")}
        description={isAdmin ? t("subtitleAdmin") : t("subtitleManager")}
      />
      <Tabs
        label={t("title")}
        value={tab}
        onChange={(k) => {
          setTab(k);
          setFilter((f) => ({ ...f, status: undefined }));
        }}
        items={tabs}
      >
        {tab === "visitors" ? (
          <VisitorsCard />
        ) : (
          <div className="stack">
            <ReportFilters
              value={filter}
              onChange={setFilter}
              statusOptions={statusOptions}
              showRoute={tab !== "stores" || isAdmin}
            />
            {tab === "reservations" && <ReservationsReportView filter={filter} />}
            {tab === "journeys" && <JourneysReportView filter={filter} />}
            {tab === "utilization" && <SeatUtilizationReportView filter={filter} />}
            {tab === "stores" && <StoreReportView filter={filter} />}
          </div>
        )}
      </Tabs>
    </div>
  );
}
