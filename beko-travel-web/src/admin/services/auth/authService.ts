import { api, refreshSession } from "@admin/services/api/client";
import type { CurrentUser, LoginRequest, TokenResponse } from "@admin/types/auth";
import { tokenStorage } from "./tokenStorage";

/**
 * Username/password today. Additional providers (e.g. Google) only need another method that ends with
 * `tokenStorage.setTokens(...)` — the rest of the app depends on CurrentUser, not on how it was obtained.
 */
export const authService = {
  async login(credentials: LoginRequest): Promise<void> {
    const tokens = await api.publicPost<TokenResponse>("/auth/login", credentials);
    tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken);
  },

  /** Restores a session after reload using the persisted refresh token. */
  async restore(): Promise<boolean> {
    if (!tokenStorage.getRefreshToken()) return false;
    const restored = await refreshSession();
    if (!restored) tokenStorage.clear();
    return restored;
  },

  me: () => api.get<CurrentUser>("/auth/me"),

  async logout(): Promise<void> {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      if (tokenStorage.getAccessToken()) {
        await api.post<void>("/auth/logout", refreshToken ? { refreshToken } : undefined);
      }
    } finally {
      tokenStorage.clear();
    }
  },
};
