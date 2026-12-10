export const ROLES = ["ADMIN", "STORE_MANAGER", "USER"] as const;
export type Role = (typeof ROLES)[number];

/** Permission names exactly as granted by the backend. */
export type Permission =
  | "USER_VIEW_SELF"
  | "USER_UPDATE_SELF"
  | "USER_MANAGE"
  | "STORE_VIEW"
  | "STORE_MANAGE"
  | "BUS_VIEW"
  | "BUS_MANAGE"
  | "ROUTE_VIEW"
  | "ROUTE_MANAGE"
  | "JOURNEY_VIEW"
  | "JOURNEY_CREATE"
  | "JOURNEY_UPDATE"
  | "JOURNEY_CANCEL"
  | "RESERVATION_CREATE"
  | "RESERVATION_VIEW_SELF"
  | "RESERVATION_VIEW"
  | "RESERVATION_CANCEL_SELF"
  | "RESERVATION_CANCEL"
  | "RESERVATION_CONFIRM"
  | "PAYMENT_RECORD"
  | "SHIPMENT_MANAGE"
  | "CHECKIN_VIEW"
  | "CHECKIN_EXECUTE"
  | "REPORT_VIEW"
  | "AUDIT_VIEW"
  | "SYSTEM_MANAGE";

export const LANGUAGES = ["en", "sq", "it", "fr"] as const;
export type Language = (typeof LANGUAGES)[number];

export const THEMES = ["LIGHT", "DARK", "SYSTEM"] as const;
export type Theme = (typeof THEMES)[number];

export type UserStatus = "ACTIVE" | "INACTIVE" | "LOCKED";

export interface LoginRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

/** GET /auth/me — roles/permissions always come from here, never from local storage. */
export interface CurrentUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: Role[];
  permissions: Permission[];
  storeIds: string[];
  preferredLanguage: Language;
  preferredTheme: Theme;
}
