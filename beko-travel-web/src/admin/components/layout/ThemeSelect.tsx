import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePreferencesStore } from "@admin/stores/preferencesStore";
import { THEMES, type Theme } from "@admin/types/auth";

const ICONS = { LIGHT: Sun, DARK: Moon, SYSTEM: Monitor } as const;

export function ThemeSelect() {
  const { t } = useTranslation();
  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const Icon = ICONS[theme];
  return (
    <label className="compact-select">
      <Icon size={16} aria-hidden="true" />
      <span className="sr-only">{t("header.theme")}</span>
      <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
        {THEMES.map((value) => (
          <option key={value} value={value}>
            {t(`themes.${value}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
