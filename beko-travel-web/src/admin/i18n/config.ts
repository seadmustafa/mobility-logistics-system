import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { setLanguageProvider } from "@admin/services/api/client";
import { LANGUAGES, type Language } from "@admin/types/auth";
import { resources } from "./resources";

export const NAMESPACES = [
  "common",
  "auth",
  "dashboard",
  "journeys",
  "reservations",
  "checkin",
  "management",
  "reports",
  "settings",
  "errors",
  "shipments",
] as const;

export function isLanguage(value: string | null | undefined): value is Language {
  return !!value && (LANGUAGES as readonly string[]).includes(value);
}

export function initI18n(language: Language = "en") {
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources,
      lng: language,
      fallbackLng: "en",
      supportedLngs: [...LANGUAGES],
      ns: [...NAMESPACES],
      defaultNS: "common",
      interpolation: { escapeValue: false },
      returnNull: false,
    });
    setLanguageProvider(() => i18n.language || "en");
    i18n.on("languageChanged", (lng) => document.documentElement.setAttribute("lang", lng));
  } else if (i18n.language !== language) {
    void i18n.changeLanguage(language);
  }
  return i18n;
}

export default i18n;
