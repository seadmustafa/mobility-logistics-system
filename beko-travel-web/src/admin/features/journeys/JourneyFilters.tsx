import { useTranslation } from "react-i18next";
import { Input } from "@admin/components/ui/Input";
import { Select } from "@admin/components/ui/Select";
import type { DepartureWindow } from "./mappers";

export interface JourneyFilterValues {
  maxPrice: string;
  window: DepartureWindow;
  sort: string;
}

export function JourneyFilters({
  value,
  onChange,
}: {
  value: JourneyFilterValues;
  onChange: (v: JourneyFilterValues) => void;
}) {
  const { t } = useTranslation("journeys");
  const windows: DepartureWindow[] = ["any", "morning", "afternoon", "evening", "night"];
  return (
    <div className="filters" aria-label={t("filters")} role="group">
      <Input
        id="maxPrice"
        type="number"
        min={0}
        inputMode="decimal"
        label={t("maxPrice")}
        value={value.maxPrice}
        onChange={(e) => onChange({ ...value, maxPrice: e.target.value })}
      />
      <Select
        id="departureWindow"
        label={t("departureTime")}
        value={value.window}
        onChange={(e) => onChange({ ...value, window: e.target.value as DepartureWindow })}
        options={windows.map((w) => ({ value: w, label: t(`windows.${w}`) }))}
      />
      <Select
        id="sort"
        label={t("sortBy")}
        value={value.sort}
        onChange={(e) => onChange({ ...value, sort: e.target.value })}
        options={[
          { value: "departureTime,asc", label: t("sort.departureAsc") },
          { value: "price,asc", label: t("sort.priceAsc") },
          { value: "price,desc", label: t("sort.priceDesc") },
        ]}
      />
    </div>
  );
}
