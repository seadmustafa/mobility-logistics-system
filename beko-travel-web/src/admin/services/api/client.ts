import { config } from "@admin/constants/config";
import { tokenStorage } from "@admin/services/auth/tokenStorage";
import type { ApiEnvelope } from "@admin/types/api";
import type { TokenResponse as AuthTokenResponse } from "@admin/types/auth";
import { ApiError } from "./ApiError";
import { authEvents } from "./authEvents";

type QueryValue = string | number | boolean | undefined | null;
export type Query = Record<string, QueryValue>;

interface RequestOptions {
  query?: Query;
  body?: unknown;
  /** Attach the bearer token (default true). */
  auth?: boolean;
  signal?: AbortSignal;
  /** Accept header; JSON unless a file is downloaded. */
  accept?: string;
}

let languageProvider: () => string = () => "en";

/** Lets i18n tell the client which Accept-Language to send, without a hard dependency. */
export function setLanguageProvider(provider: () => string): void {
  languageProvider = provider;
}

export function buildUrl(path: string, query?: Query): string {
  // Relative base (/api/v1) resolves against the current origin.
  const url = new URL(config.apiBaseUrl.replace(/\/$/, "") + path, window.location.origin);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

let refreshInFlight: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  // Read inside the lock: another tab may have rotated the token meanwhile.
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) return false;
  try {
    const response = await fetch(buildUrl("/auth/refresh"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) return false;
    const envelope = (await response.json()) as ApiEnvelope<AuthTokenResponse>;
    tokenStorage.setTokens(envelope.data.accessToken, envelope.data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

/**
 * Refresh tokens rotate on every use and the backend revokes all sessions when a rotated token is reused.
 * Therefore refreshes are single-flight within a tab and serialized across tabs (Web Locks API).
 */
export function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
    // `then` unwraps the lock's result (typed as a nested promise by some TypeScript DOM libs).
    const run: Promise<boolean> = locks
      ? locks.request("br-token-refresh", doRefresh).then((ok) => ok)
      : doRefresh();
    refreshInFlight = run.finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function send(method: string, path: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {
    // Files (ticket PDF) are asked for as such; errors still come back as JSON.
    Accept: options.accept ?? "application/json",
    "Accept-Language": languageProvider(),
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const token = options.auth === false ? null : tokenStorage.getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    return await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw ApiError.network();
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const envelope = (await response.json()) as ApiEnvelope<null>;
    if (envelope.error) {
      return new ApiError(
        response.status,
        envelope.error.code,
        envelope.error.message,
        envelope.error.details,
      );
    }
  } catch {
    // non-JSON error body
  }
  return new ApiError(
    response.status,
    response.status >= 500 ? "INTERNAL_ERROR" : "UNKNOWN_ERROR",
    response.statusText,
  );
}

/** Sends a request, refreshing an expired access token once; failures become ApiError. */
async function requestRaw(
  method: string,
  path: string,
  options: RequestOptions = {},
): Promise<Response> {
  let response = await send(method, path, options);

  if (response.status === 401 && options.auth !== false && tokenStorage.getRefreshToken()) {
    const refreshed = await refreshSession();
    if (refreshed) {
      response = await send(method, path, options);
    }
  }

  if (!response.ok) {
    const error = await toApiError(response);
    if (response.status === 401 && options.auth !== false) {
      tokenStorage.clear();
      authEvents.emitSessionExpired();
    }
    throw error;
  }
  return response;
}

/**
 * Central HTTP entry point. Unwraps the `{ success, data }` envelope, converts failures into ApiError,
 * and transparently refreshes an expired access token once.
 */
export async function request<T>(
  method: string,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await requestRaw(method, path, options);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  if (!text) return undefined as T;
  return (JSON.parse(text) as ApiEnvelope<T>).data;
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) =>
    request<T>("GET", path, { query, signal }),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, { body }),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, { body }),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, { body }),
  publicGet: <T>(path: string, query?: Query, signal?: AbortSignal) =>
    request<T>("GET", path, { query, signal, auth: false }),
  publicPost: <T>(path: string, body?: unknown) => request<T>("POST", path, { body, auth: false }),
  /** A file (e.g. the ticket PDF) with the same authentication and error handling. */
  blob: (path: string) =>
    requestRaw("GET", path, { accept: "application/pdf, application/json;q=0.9, */*;q=0.8" }).then(
      (r) => r.blob(),
    ),
};
