import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { PAGE_TITLES } from "@admin/constants/navigation";
import { useUiStore } from "@admin/stores/uiStore";
import { BUSINESS_TIME_ZONE } from "@admin/utils/format";
import { LanguageSelect } from "./LanguageSelect";
import { ThemeSelect } from "./ThemeSelect";
import { UserMenu } from "./UserMenu";

const LOCALE_TAGS: Record<string, string> = { en: "en-GB", sq: "sq-AL", it: "it-IT", fr: "fr-FR" };

/** "Tuesday, 8 Dec · 11:20" in Albania's time, refreshed every minute: the office works by the clock. */
function useNowLabel(language: string): string {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const tag = LOCALE_TAGS[language] ?? language;
  const day = new Intl.DateTimeFormat(tag, {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: BUSINESS_TIME_ZONE,
  }).format(now);
  const time = new Intl.DateTimeFormat(tag, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: BUSINESS_TIME_ZONE,
  }).format(now);
  return `${day} · ${time}`;
}

export function Header() {
  const { t, i18n } = useTranslation();
  const nowLabel = useNowLabel(i18n.language || "en");
  const location = useLocation();
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);
  const section = "/" + (location.pathname.split("/")[1] ?? "");
  const titleKey = PAGE_TITLES[section];

  return (
    <header className="app-header">
      <button
        type="button"
        className="icon-btn show-mobile"
        aria-label={t("actions.openMenu")}
        aria-controls="app-sidebar"
        aria-expanded={sidebarOpen}
        onClick={() => setSidebarOpen(true)}
      >
        <Menu size={20} />
      </button>
      <div className="header-heading">
        <p className="header-title">{titleKey ? t(titleKey) : t("appName")}</p>
        <p className="header-date">{nowLabel}</p>
      </div>
      <div className="header-actions">
        <LanguageSelect />
        <ThemeSelect />
        <UserMenu />
      </div>
    </header>
  );
}
