import { RouterProvider } from "react-router-dom";
import { AppProviders } from "@admin/app/providers";
import { createAppRouter } from "@admin/app/router";
import { ADMIN_ROOT_ID } from "@admin/constants/config";
import { initI18n, isLanguage } from "@admin/i18n/config";
import { usePreferencesStore } from "@admin/stores/preferencesStore";
import "@admin/styles/tokens.css";
import "@admin/styles/global.css";
import "@admin/styles/components.css";

// Staff panel, mounted by the website's /admin route (client-only). It keeps its own router (React Router,
// basename /admin), i18n, theme and stylesheet; its CSS is scoped to the wrapper below (postcss.config.js).
const stored = usePreferencesStore.getState().language;
initI18n(isLanguage(stored) ? stored : "en");

// Archivo (DESIGN.md): one family with a width axis, loaded with the panel only. The website keeps its fonts.
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap";
if (typeof document !== "undefined" && !document.querySelector(`link[href="${FONT_HREF}"]`)) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = FONT_HREF;
  document.head.appendChild(link);
}

// Created when this chunk loads, not during render: React Router touches window.history on creation, which
// the website's router listens to (doing that inside a render makes React warn about cross-component updates).
const router = createAppRouter();

export default function AdminApp() {
  return (
    <div id={ADMIN_ROOT_ID} className="admin-app" data-theme="light">
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </div>
  );
}
