import { STORAGE_KEYS } from "@admin/constants/storageKeys";

/**
 * The single place that knows where tokens live.
 * - The access token is kept in memory only (lost on reload, re-obtained via refresh).
 * - The refresh token is persisted so sessions survive reloads. If the backend later moves refresh tokens
 *   into an httpOnly cookie, only this module and authService need to change.
 */
let accessToken: string | null = null;

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const tokenStorage = {
  getAccessToken: (): string | null => accessToken,
  getRefreshToken: (): string | null => safeStorage()?.getItem(STORAGE_KEYS.refreshToken) ?? null,
  setTokens(access: string, refresh: string): void {
    accessToken = access;
    safeStorage()?.setItem(STORAGE_KEYS.refreshToken, refresh);
  },
  clear(): void {
    accessToken = null;
    safeStorage()?.removeItem(STORAGE_KEYS.refreshToken);
  },
};
