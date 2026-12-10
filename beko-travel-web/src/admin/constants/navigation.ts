import {
  BarChart3,
  Bus,
  LayoutDashboard,
  Package,
  ScanLine,
  Settings,
  Ticket,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@admin/types/auth";
import { PATHS } from "./routes";

export interface NavItem {
  key: string;
  path: string;
  /** i18n key in the `common` namespace. */
  labelKey: string;
  icon: LucideIcon;
}

const dashboard: NavItem = {
  key: "dashboard",
  path: PATHS.dashboard,
  labelKey: "nav.dashboard",
  icon: LayoutDashboard,
};
const settings: NavItem = {
  key: "settings",
  path: PATHS.settings,
  labelKey: "nav.settings",
  icon: Settings,
};

/** Navigation per role, as specified for the MVP. */
export const NAVIGATION: Record<Role, NavItem[]> = {
  USER: [
    dashboard,
    { key: "journeys", path: PATHS.journeys, labelKey: "nav.searchJourneys", icon: Bus },
    { key: "reservations", path: PATHS.reservations, labelKey: "nav.myReservations", icon: Ticket },
    settings,
  ],
  STORE_MANAGER: [
    dashboard,
    { key: "journeys", path: PATHS.journeys, labelKey: "nav.journeys", icon: Bus },
    { key: "reservations", path: PATHS.reservations, labelKey: "nav.reservations", icon: Ticket },
    { key: "shipments", path: PATHS.shipments, labelKey: "nav.shipments", icon: Package },
    { key: "checkIn", path: PATHS.checkIn, labelKey: "nav.checkIn", icon: ScanLine },
    { key: "reports", path: PATHS.reports, labelKey: "nav.reports", icon: BarChart3 },
    settings,
  ],
  ADMIN: [
    dashboard,
    { key: "journeys", path: PATHS.journeys, labelKey: "nav.journeys", icon: Bus },
    { key: "reservations", path: PATHS.reservations, labelKey: "nav.reservations", icon: Ticket },
    { key: "shipments", path: PATHS.shipments, labelKey: "nav.shipments", icon: Package },
    { key: "management", path: PATHS.management, labelKey: "nav.management", icon: Wrench },
    { key: "reports", path: PATHS.reports, labelKey: "nav.reports", icon: BarChart3 },
    settings,
  ],
};

/** Most privileged role wins when a user has several (the backend allows more than one). */
export function primaryRole(roles: readonly Role[]): Role {
  if (roles.includes("ADMIN")) return "ADMIN";
  if (roles.includes("STORE_MANAGER")) return "STORE_MANAGER";
  return "USER";
}

export const PAGE_TITLES: Record<string, string> = {
  [PATHS.dashboard]: "nav.dashboard",
  [PATHS.journeys]: "nav.journeys",
  [PATHS.reservations]: "nav.reservations",
  [PATHS.checkIn]: "nav.checkIn",
  [PATHS.shipments]: "nav.shipments",
  [PATHS.management]: "nav.management",
  [PATHS.reports]: "nav.reports",
  [PATHS.settings]: "nav.settings",
};
