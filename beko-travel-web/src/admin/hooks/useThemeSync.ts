import { useEffect } from "react";
import { ADMIN_ROOT_ID } from "@admin/constants/config";
import { usePreferencesStore } from "@admin/stores/preferencesStore";

/**
 * Applies LIGHT/DARK/SYSTEM to the staff panel's root element (data-theme), following the OS setting for
 * SYSTEM. Scoped to #admin-root so the public website's own theme is untouched.
 */
export function useThemeSync(): void {
  const theme = usePreferencesStore((s) => s.theme);
  useEffect(() => {
    const root = document.getElementById(ADMIN_ROOT_ID) ?? document.documentElement;
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "DARK" || (theme === "SYSTEM" && !!media?.matches);
      root.setAttribute("data-theme", dark ? "dark" : "light");
    };
    apply();
    if (theme !== "SYSTEM" || !media) return;
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);
}
