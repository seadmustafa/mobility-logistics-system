import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import i18n, { initI18n } from "@admin/i18n/config";
import { tokenStorage } from "@admin/services/auth/tokenStorage";
import { usePreferencesStore } from "@admin/stores/preferencesStore";
import { useToastStore } from "@admin/components/feedback/toastStore";
import { resetDb } from "./fixtures";
import { server } from "./server";

initI18n("en");

// jsdom gaps
if (!window.matchMedia) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}
Element.prototype.scrollIntoView = () => undefined;

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(async () => {
  cleanup();
  server.resetHandlers();
  resetDb();
  tokenStorage.clear();
  localStorage.clear();
  usePreferencesStore.setState({ theme: "SYSTEM", language: "en" });
  useToastStore.setState({ toasts: [] });
  await i18n.changeLanguage("en");
});
afterAll(() => server.close());
