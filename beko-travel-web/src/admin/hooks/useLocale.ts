import { useTranslation } from "react-i18next";
import * as format from "@admin/utils/format";

/** Formatting helpers bound to the active UI language. */
export function useLocale() {
  const { i18n } = useTranslation();
  const locale = i18n.language || "en";
  return {
    locale,
    date: (iso: string | null | undefined) => format.formatDate(iso, locale),
    longDate: (iso: string | null | undefined) => format.formatLongDate(iso, locale),
    time: (iso: string | null | undefined) => format.formatTime(iso, locale),
    dateTime: (iso: string | null | undefined) => format.formatDateTime(iso, locale),
    currency: (amount: number | null | undefined, currency: string) =>
      format.formatCurrency(amount, currency, locale),
    number: (value: number) => format.formatNumber(value, locale),
    percent: (value: number) => format.formatPercent(value, locale),
  };
}
