import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "@admin/components/feedback/toastStore";
import { authEvents } from "@admin/services/api/authEvents";
import { authService } from "@admin/services/auth/authService";
import { tokenStorage } from "@admin/services/auth/tokenStorage";
import { usePreferencesStore } from "@admin/stores/preferencesStore";
import type { CurrentUser, LoginRequest, Permission, Role } from "@admin/types/auth";
import { AuthContext, type AuthContextValue, type AuthStatus } from "./AuthContext";

/**
 * Owns the session. Identity, roles and permissions always come from GET /auth/me — never from storage.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const userRef = useRef<CurrentUser | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const applyServerPreferences = useCallback((me: CurrentUser) => {
    const prefs = usePreferencesStore.getState();
    prefs.setLanguage(me.preferredLanguage);
    prefs.setTheme(me.preferredTheme);
  }, []);

  const loadUser = useCallback(async () => {
    const me = await authService.me();
    setUser(me);
    setStatus("authenticated");
    return me;
  }, []);

  // Restore a session after a page reload.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const restored = await authService.restore();
      if (cancelled) return;
      if (!restored) {
        setStatus("anonymous");
        return;
      }
      try {
        await loadUser();
      } catch {
        if (!cancelled) {
          tokenStorage.clear();
          setStatus("anonymous");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadUser]);

  // The HTTP layer reports an unrecoverable 401.
  useEffect(
    () =>
      authEvents.onSessionExpired(() => {
        if (userRef.current) toast.warning(t("errors:SESSION_EXPIRED"));
        setUser(null);
        setStatus("anonymous");
        queryClient.clear();
      }),
    [queryClient, t],
  );

  const login = useCallback(
    async (credentials: LoginRequest) => {
      await authService.login(credentials);
      const me = await loadUser();
      applyServerPreferences(me);
    },
    [loadUser, applyServerPreferences],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setStatus("anonymous");
      queryClient.clear();
    }
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    await loadUser();
  }, [loadUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === "authenticated",
      isLoading: status === "loading",
      login,
      logout,
      refreshUser,
      hasRole: (...roles: Role[]) => !!user && roles.some((r) => user.roles.includes(r)),
      hasPermission: (...permissions: Permission[]) =>
        !!user && permissions.some((p) => user.permissions.includes(p)),
    }),
    [user, status, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
