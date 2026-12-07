import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { PAGE_TITLES } from "@admin/constants/navigation";
import { useUiStore } from "@admin/stores/uiStore";
import { LanguageSelect } from "./LanguageSelect";
import { ThemeSelect } from "./ThemeSelect";
import { UserMenu } from "./UserMenu";

export function Header() {
  const { t } = useTranslation();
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
      <p className="header-title">{titleKey ? t(titleKey) : t("appName")}</p>
      <div className="header-actions">
        <LanguageSelect />
        <ThemeSelect />
        <UserMenu />
      </div>
    </header>
  );
}
