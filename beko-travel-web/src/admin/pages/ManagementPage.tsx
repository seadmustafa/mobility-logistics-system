import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@admin/components/common/PageHeader";
import { Tabs } from "@admin/components/ui/Tabs";
import { BusesSection } from "@admin/features/management/BusesSection";
import { JourneysSection } from "@admin/features/management/JourneysSection";
import { RoutesSection } from "@admin/features/management/RoutesSection";
import { StoresSection } from "@admin/features/management/StoresSection";
import { UsersSection } from "@admin/features/management/UsersSection";

const TABS = ["users", "stores", "buses", "routes", "journeys"] as const;
type ManagementTab = (typeof TABS)[number];

export default function ManagementPage() {
  const { t } = useTranslation("management");
  const [params, setParams] = useSearchParams();
  const initial = (TABS as readonly string[]).includes(params.get("tab") ?? "")
    ? (params.get("tab") as ManagementTab)
    : "users";
  const [tab, setTab] = useState<ManagementTab>(initial);

  return (
    <div className="stack">
      <PageHeader title={t("title")} description={t("subtitle")} />
      <Tabs
        label={t("title")}
        value={tab}
        onChange={(k) => {
          setTab(k);
          setParams({ tab: k }, { replace: true });
        }}
        items={TABS.map((k) => ({ key: k, label: t(`tabs.${k}`) }))}
      >
        {tab === "users" && <UsersSection />}
        {tab === "stores" && <StoresSection />}
        {tab === "buses" && <BusesSection />}
        {tab === "routes" && <RoutesSection />}
        {tab === "journeys" && <JourneysSection />}
      </Tabs>
    </div>
  );
}
