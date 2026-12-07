import clsx from "clsx";
import { useEffect } from "react";
import { BusFront, LogOut, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { NAVIGATION, primaryRole } from "@admin/constants/navigation";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";
import { useUiStore } from "@admin/stores/uiStore";

/** Role-driven navigation. Desktop: fixed sidebar. Mobile: off-canvas drawer. */
export function Sidebar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const open = useUiStore((s) => s.sidebarOpen);
  const setOpen = useUiStore((s) => s.setSidebarOpen);

  useEffect(() => setOpen(false), [location.pathname, setOpen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  if (!user) return null;
  const items = NAVIGATION[primaryRole(user.roles)];

  return (
    <>
      {open && (
        <div className="drawer-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
      )}
      <aside
        id="app-sidebar"
        className={clsx("app-sidebar", open && "app-sidebar-open")}
        aria-label={t("nav.label")}
      >
        <div className="sidebar-brand">
          <BusFront size={22} aria-hidden="true" />
          <span>{t("appName")}</span>
          <button
            type="button"
            className="icon-btn show-mobile"
            onClick={() => setOpen(false)}
            aria-label={t("actions.closeMenu")}
          >
            <X size={18} />
          </button>
        </div>
        <nav>
          <ul className="nav-list">
            {items.map(({ key, path, labelKey, icon: Icon }) => (
              <li key={key}>
                <NavLink
                  to={path}
                  className={({ isActive }) => clsx("nav-link", isActive && "nav-link-active")}
                >
                  <Icon size={18} aria-hidden="true" />
                  {t(labelKey)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          className="nav-link nav-logout"
          onClick={() => void logout().then(() => navigate(PATHS.login, { replace: true }))}
        >
          <LogOut size={18} aria-hidden="true" />
          {t("nav.logout")}
        </button>
      </aside>
    </>
  );
}
