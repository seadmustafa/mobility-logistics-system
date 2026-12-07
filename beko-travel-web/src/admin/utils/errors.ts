import type { TFunction } from "i18next";
import { isApiError } from "@admin/services/api/ApiError";

/**
 * Maps any error to a localized, user-friendly message. Backend error codes are translated via the
 * `errors` namespace; unknown codes fall back to the backend's default (already localized) message.
 */
export function errorMessage(error: unknown, t: TFunction): string {
  if (isApiError(error)) {
    return t(`errors:${error.code}`, { defaultValue: error.message || t("errors:UNKNOWN_ERROR") });
  }
  return t("errors:UNKNOWN_ERROR");
}

/** Field-level messages from a VALIDATION_FAILED response, keyed by field path. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!isApiError(error) || error.code !== "VALIDATION_FAILED") return {};
  return Object.fromEntries(
    error.details.filter((d) => d.field).map((d) => [d.field as string, d.message ?? d.code ?? ""]),
  );
}
