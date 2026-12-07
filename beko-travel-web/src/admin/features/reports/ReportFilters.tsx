import { useTranslation } from "react-i18next";
import { DatePicker } from "@admin/components/ui/Input";
import { Select, type SelectOption } from "@admin/components/ui/Select";
import { useRoutes, useStores } from "@admin/features/management/queries";
import type { ReportFilter } from "@admin/types/api";

interface Props {
  value: ReportFilter;
  onChange: (value: ReportFilter) => void;
  statusOptions?: SelectOption[];
  showRoute?: boolean;
}

export function ReportFilters({ value, onChange, statusOptions, showRoute = true }: Props) {
  const { t } = useTranslation(["reports", "common"]);
  const stores = useStores({ size: 100 });
  const routes = useRoutes({ size: 100 }, showRoute);
  const set = (patch: Partial<ReportFilter>) => onChange({ ...value, ...patch });
  return (
    <div className="filters" role="group" aria-label={t("filters")}>
      <DatePicker
        id="rFrom"
        label={t("from")}
        value={value.from ?? ""}
        max={value.to}
        onChange={(e) => set({ from: e.target.value || undefined })}
      />
      <DatePicker
        id="rTo"
        label={t("to")}
        value={value.to ?? ""}
        min={value.from}
        onChange={(e) => set({ to: e.target.value || undefined })}
      />
      <Select
        id="rStore"
        label={t("store")}
        value={value.storeId ?? ""}
        placeholder={t("common:labels.all")}
        options={(stores.data?.items ?? []).map((s) => ({
          value: s.id,
          label: `${s.code} · ${s.name}`,
        }))}
        onChange={(e) => set({ storeId: e.target.value || undefined })}
      />
      {showRoute && (
        <Select
          id="rRoute"
          label={t("route")}
          value={value.routeId ?? ""}
          placeholder={t("common:labels.all")}
          options={(routes.data?.items ?? []).map((r) => ({ value: r.id, label: r.code }))}
          onChange={(e) => set({ routeId: e.target.value || undefined })}
        />
      )}
      {statusOptions && (
        <Select
          id="rStatus"
          label={t("common:labels.status")}
          value={value.status ?? ""}
          placeholder={t("common:labels.all")}
          options={statusOptions}
          onChange={(e) => set({ status: e.target.value || undefined })}
        />
      )}
    </div>
  );
}
