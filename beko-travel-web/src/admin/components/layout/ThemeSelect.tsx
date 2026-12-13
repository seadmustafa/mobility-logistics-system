import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePreferencesStore } from "@admin/stores/preferencesStore";
import { playSwitchTransition } from "./switchTransition";

function systemIsDark() {
  return (
    typeof window !== "undefined" && !!window.matchMedia?.("(prefers-color-scheme: dark)").matches
  );
}

/**
 * Light / dark toggle for the header: a sun or a moon, switching with a soft cross-fade. "System" stays
 * available in Settings.
 */
export function ThemeSelect() {
  const { t } = useTranslation();
  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const dark = theme === "DARK" || (theme === "SYSTEM" && systemIsDark());
  const next = dark ? "LIGHT" : "DARK";
  const Icon = dark ? Moon : Sun;
  const label = `${t("header.theme")}: ${t(`themes.${dark ? "DARK" : "LIGHT"}`)} → ${t(`themes.${next}`)}`;
  return (
    <button
      type="button"
      className="icon-btn switch-btn"
      aria-label={label}
      title={label}
      onClick={() => {
        playSwitchTransition("theme");
        setTheme(next);
      }}
    >
      <Icon key={dark ? "dark" : "light"} size={18} aria-hidden="true" className="switch-anim" />
    </button>
  );
}
