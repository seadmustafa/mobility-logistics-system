import { useTranslation } from "react-i18next";
import { Languages } from "lucide-react";
import { usePreferencesStore } from "@admin/stores/preferencesStore";
import { LANGUAGES, type Language } from "@admin/types/auth";

/** Compact language switcher for the header. The change is persisted locally (and to the profile in Settings). */
export function LanguageSelect() {
  const { t } = useTranslation();
  const language = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  return (
    <label className="compact-select">
      <Languages size={16} aria-hidden="true" />
      <span className="sr-only">{t("header.language")}</span>
      <select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
        {LANGUAGES.map((lng) => (
          <option key={lng} value={lng}>
            {t(`languages.${lng}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
