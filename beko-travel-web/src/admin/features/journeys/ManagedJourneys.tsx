import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { DatePicker } from "@admin/components/ui/Input";
import { Pagination } from "@admin/components/ui/Pagination";
import { Select } from "@admin/components/ui/Select";
import type { Journey, JourneyStatus } from "@admin/types/api";
import { todayIso } from "@admin/utils/format";
import { JourneyTable } from "./JourneyTable";
import { useManagedJourneys } from "./queries";
import type { ReactNode } from "react";

const STATUSES: JourneyStatus[] = ["SCHEDULED", "BOARDING", "DEPARTED", "COMPLETED", "CANCELLED"];

/** Journeys in the caller's store scope (all statuses). Used by staff on /journeys and in Management. */
export function ManagedJourneys({
  actions,
  toolbar,
}: {
  actions?: (j: Journey) => ReactNode;
  toolbar?: ReactNode;
}) {
  const { t } = useTranslation(["journeys", "common"]);
  const [from, setFrom] = useState(todayIso());
  const [status, setStatus] = useState<JourneyStatus | "">("");
  const [page, setPage] = useState(0);
  const query = useManagedJourneys({
    from: from || undefined,
    status: status || undefined,
    page,
    size: 20,
  });

  return (
    <div className="stack">
      <div className="filters">
        <DatePicker
          id="managedFrom"
          label={t("fromDate")}
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(0);
          }}
        />
        <Select
          id="managedStatus"
          label={t("common:labels.status")}
          value={status}
          placeholder={t("common:labels.all")}
          options={STATUSES.map((s) => ({ value: s, label: t(`common:status.${s}`) }))}
          onChange={(e) => {
            setStatus(e.target.value as JourneyStatus | "");
            setPage(0);
          }}
        />
        {toolbar}
      </div>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={<EmptyState title={t("noManagedJourneys")} />}
      >
        {(data) => (
          <>
            <JourneyTable journeys={data.items} actions={actions} />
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
