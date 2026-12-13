import { useTranslation } from "react-i18next";
import { Languages } from "lucide-react";
import { usePreferencesStore } from "@admin/stores/preferencesStore";
import { LANGUAGES } from "@admin/types/auth";
import { playSwitchTransition } from "./switchTransition";

/**
 * Language switcher for the header: one icon button showing the current language; each click moves to the
 * next one (English → Shqip → Italiano → Français). Persisted locally (and to the profile in Settings).
 */
export function LanguageSelect() {
  const { t } = useTranslation();
  const language = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const next = LANGUAGES[(LANGUAGES.indexOf(language) + 1) % LANGUAGES.length] ?? "en";
  const label = `${t("header.language")}: ${t(`languages.${language}`)} → ${t(`languages.${next}`)}`;
  return (
    <button
      type="button"
      className="icon-btn switch-btn"
      aria-label={label}
      title={label}
      onClick={() => {
        playSwitchTransition("language");
        setLanguage(next);
      }}
    >
      <Languages size={17} aria-hidden="true" />
      <span key={language} className="switch-code switch-anim" aria-hidden="true">
        {language.toUpperCase()}
      </span>
    </button>
  );
}
