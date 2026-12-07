import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { STORAGE_KEYS } from "@admin/constants/storageKeys";
import type { Language, Theme } from "@admin/types/auth";

interface PreferencesState {
  theme: Theme;
  language: Language;
  setTheme: (theme: Theme) => void;
  setLanguage: (language: Language) => void;
}

/** UI preferences only (theme, language). Server data never lives in Zustand. */
export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: "SYSTEM",
      language: "en",
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
    }),
    { name: STORAGE_KEYS.preferences, storage: createJSONStorage(() => localStorage) },
  ),
);
