import { createContext } from "react";
import type { CurrentUser, LoginRequest, Permission, Role } from "@admin/types/auth";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

export interface AuthContextValue {
  user: CurrentUser | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  /** Re-reads /auth/me (e.g. after the profile was updated). */
  refreshUser: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
  hasPermission: (...permissions: Permission[]) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
