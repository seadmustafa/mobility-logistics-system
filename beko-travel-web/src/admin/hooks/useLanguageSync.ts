import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { usePreferencesStore } from "@admin/stores/preferencesStore";

/** Keeps i18next in sync with the persisted language preference. */
export function useLanguageSync(): void {
  const language = usePreferencesStore((s) => s.language);
  const { i18n } = useTranslation();
  useEffect(() => {
    if (i18n.language !== language) void i18n.changeLanguage(language);
  }, [language, i18n]);
}
