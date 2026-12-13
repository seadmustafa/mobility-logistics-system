import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@admin/components/common/PageHeader";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { Pagination } from "@admin/components/ui/Pagination";
import { Tabs } from "@admin/components/ui/Tabs";
import { useAuth } from "@admin/features/auth/useAuth";
import { JourneyCard } from "@admin/features/journeys/JourneyCard";
import { JourneyFilters, type JourneyFilterValues } from "@admin/features/journeys/JourneyFilters";
import {
  JourneySearchForm,
  type JourneySearchValues,
} from "@admin/features/journeys/JourneySearchForm";
import { ManagedJourneys } from "@admin/features/journeys/ManagedJourneys";
import {
  inDepartureWindow,
  toJourneyCard,
  type DepartureWindow,
} from "@admin/features/journeys/mappers";
import { useJourneys } from "@admin/features/journeys/queries";
import type { JourneySearchParams } from "@admin/types/api";

function JourneySearch() {
  const { t } = useTranslation("journeys");
  const [params, setParams] = useSearchParams();

  const search: JourneySearchValues = {
    origin: params.get("origin") ?? "",
    destination: params.get("destination") ?? "",
    date: params.get("date") ?? "",
    passengers: Number(params.get("passengers") ?? "1") || 1,
  };
  const filters: JourneyFilterValues = {
    maxPrice: params.get("maxPrice") ?? "",
    window: (params.get("window") as DepartureWindow | null) ?? "any",
    sort: params.get("sort") ?? "departureTime,asc",
  };
  const page = Number(params.get("page") ?? "0") || 0;

  const apiParams: JourneySearchParams = useMemo(
    () => ({
      origin: search.origin || undefined,
      destination: search.destination || undefined,
      date: search.date || undefined,
      passengers: search.passengers,
      maximumPrice: filters.maxPrice ? Number(filters.maxPrice) : undefined,
      sort: filters.sort,
      page,
      size: 10,
    }),
    [
      search.origin,
      search.destination,
      search.date,
      search.passengers,
      filters.maxPrice,
      filters.sort,
      page,
    ],
  );
  const query = useJourneys(apiParams);

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in patch)) next.delete("page");
    setParams(next, { replace: true });
  };

  return (
    <div className="stack">
      <JourneySearchForm
        key={params.toString()}
        defaultValues={search}
        loading={query.isFetching}
        onSearch={(v) =>
          update({
            origin: v.origin,
            destination: v.destination,
            date: v.date,
            passengers: String(v.passengers),
          })
        }
      />
      {/* Price, time of day and sorting are rarely needed: kept behind "More filters". */}
      <details
        className="more-filters"
        open={
          !!filters.maxPrice || filters.window !== "any" || filters.sort !== "departureTime,asc"
        }
      >
        <summary>{t("moreFilters")}</summary>
        <JourneyFilters
          value={filters}
          onChange={(f) =>
            update({
              maxPrice: f.maxPrice,
              window: f.window === "any" ? "" : f.window,
              sort: f.sort,
            })
          }
        />
      </details>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={<EmptyState title={t("noResults")} description={t("noResultsHint")} />}
      >
        {(data) => {
          const visible = data.items
            .filter((j) => inDepartureWindow(j.departureTime, filters.window))
            .map(toJourneyCard);
          return (
            <section className="stack-sm" aria-label={t("results")}>
              <p className="muted" aria-live="polite">
                {t("resultsCount", { count: data.totalElements })}
              </p>
              {visible.length === 0 ? (
                <EmptyState title={t("noResultsInWindow")} />
              ) : (
                visible.map((j) => <JourneyCard key={j.id} journey={j} />)
              )}
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                totalElements={data.totalElements}
                onChange={(p) => update({ page: String(p) })}
              />
            </section>
          );
        }}
      </QueryState>
    </div>
  );
}

export default function JourneysPage() {
  const { t } = useTranslation("journeys");
  const { hasRole } = useAuth();
  const isStaff = hasRole("ADMIN", "STORE_MANAGER");
  const [tab, setTab] = useState<"search" | "operations">("search");

  return (
    <div className="stack">
      <PageHeader title={isStaff ? t("titleStaff") : t("title")} description={t("subtitle")} />
      {isStaff ? (
        <Tabs
          label={t("titleStaff")}
          value={tab}
          onChange={setTab}
          items={[
            { key: "search", label: t("tabSearch") },
            { key: "operations", label: t("tabOperations") },
          ]}
        >
          {tab === "search" ? <JourneySearch /> : <ManagedJourneys />}
        </Tabs>
      ) : (
        <JourneySearch />
      )}
    </div>
  );
}
