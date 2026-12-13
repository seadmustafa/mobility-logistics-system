import clsx from "clsx";
import { useEffect } from "react";
import { LogOut, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { NAVIGATION, primaryRole } from "@admin/constants/navigation";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";
import { useReservations } from "@admin/features/reservations/queries";
import { useUiStore } from "@admin/stores/uiStore";

/**
 * Role-driven navigation on the night sidebar. Desktop: fixed sidebar. Mobile: off-canvas drawer. Staff see
 * how many website holds wait for confirmation next to Reservations: the one thing that needs action.
 */
export function Sidebar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const open = useUiStore((s) => s.sidebarOpen);
  const setOpen = useUiStore((s) => s.setSidebarOpen);
  const role = user ? primaryRole(user.roles) : "USER";
  const staff = role === "ADMIN" || role === "STORE_MANAGER";
  const holds = useReservations({ status: "PENDING", size: 1 }, !!user && staff);
  const waiting = holds.data?.totalElements ?? 0;

  useEffect(() => setOpen(false), [location.pathname, setOpen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  if (!user) return null;
  const items = NAVIGATION[role];
  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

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
          <NavLink to={PATHS.dashboard} className="sidebar-brand-link" aria-label={t("appName")}>
            <span className="sidebar-logo">
              <img src="/logo-wordmark.png" alt="Beko Travel" width={142} height={26} />
            </span>
            <span className="sidebar-brand-sub">{staff ? t("nav.staff") : t("roles.USER")}</span>
          </NavLink>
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
                  {key === "reservations" && staff && waiting > 0 && (
                    // Hidden from the link name; the dashboard states the count in words.
                    <span className="nav-count" aria-hidden="true">
                      {waiting}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="sidebar-foot">
          <div className="sidebar-me">
            <span className="avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="sidebar-me-text">
              <strong>
                {user.firstName} {user.lastName}
              </strong>
              <span>{t(`roles.${role}`)}</span>
            </span>
          </div>
          <button
            type="button"
            className="nav-link nav-logout"
            onClick={() => void logout().then(() => navigate(PATHS.login, { replace: true }))}
          >
            <LogOut size={18} aria-hidden="true" />
            {t("nav.logout")}
          </button>
        </div>
      </aside>
    </>
  );
}
