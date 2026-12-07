// The only place that talks HTTP to the backend. Every endpoint returns the envelope
// { success, data, error: { code, message, details }, timestamp }.

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "/api/v1";

/** Backend languages: sq, en, it, fr. German visitors get English error texts. */
let acceptLanguage = "sq";
export function setApiLanguage(lang: string) {
  acceptLanguage = lang === "de" ? "en" : lang;
}

export interface ApiErrorDetail {
  field?: string;
  code?: string;
  message?: string;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details: ApiErrorDetail[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface Envelope<T> {
  success: boolean;
  data: T;
  error?: { code: string; message: string; details?: ApiErrorDetail[] } | null;
}

export async function apiRequest<T>(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: init.method ?? "GET",
      headers: {
        Accept: "application/json",
        "Accept-Language": acceptLanguage,
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: init.signal,
    });
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK_ERROR", "The booking service cannot be reached right now.");
  }

  let envelope: Envelope<T> | undefined;
  try {
    envelope = (await response.json()) as Envelope<T>;
  } catch {
    envelope = undefined;
  }
  if (!response.ok || !envelope?.success) {
    const error = envelope?.error;
    throw new ApiError(
      response.status,
      error?.code ?? (response.status >= 500 ? "INTERNAL_ERROR" : "UNKNOWN_ERROR"),
      error?.message ?? response.statusText,
      error?.details ?? [],
    );
  }
  return envelope.data;
}
