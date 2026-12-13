import { screen, waitFor } from "@testing-library/react";
import { renderApp } from "@admin/test/renderApp";
import { usePreferencesStore } from "@admin/stores/preferencesStore";

describe("settings", () => {
  it("switches the UI language and persists the preference", async () => {
    const { user } = renderApp("/settings", { as: "USER" });
    await user.click(await screen.findByRole("radio", { name: "Albanian" }));
    expect(await screen.findByRole("heading", { name: "Cilësimet", level: 1 })).toBeInTheDocument();
    expect(usePreferencesStore.getState().language).toBe("sq");
    expect(localStorage.getItem("br.preferences")).toContain('"language":"sq"');
    expect(document.documentElement.lang).toBe("sq");
  });

  it("switches the theme", async () => {
    const { user } = renderApp("/settings", { as: "USER" });
    await user.click(await screen.findByRole("radio", { name: "Dark" }));
    await waitFor(() => expect(document.documentElement.getAttribute("data-theme")).toBe("dark"));
    await user.click(screen.getByRole("radio", { name: "Light" }));
    await waitFor(() => expect(document.documentElement.getAttribute("data-theme")).toBe("light"));
    expect(usePreferencesStore.getState().theme).toBe("LIGHT");
  });

  it("switches language from the header on the login page", async () => {
    const { user } = renderApp("/login");
    // English → Shqip → Italiano: one click per language, no dropdown.
    await user.click(await screen.findByRole("button", { name: /^Language: English/ }));
    await user.click(await screen.findByRole("button", { name: /^Gjuha|^Language/ }));
    expect(await screen.findByRole("button", { name: "Accedi" })).toBeInTheDocument();
  });

  it("toggles light and dark from the header", async () => {
    const { user } = renderApp("/dashboard", { as: "USER" });
    await user.click(await screen.findByRole("button", { name: /^Theme: Light/ }));
    await waitFor(() => expect(document.documentElement.getAttribute("data-theme")).toBe("dark"));
    expect(usePreferencesStore.getState().theme).toBe("DARK");
    await user.click(screen.getByRole("button", { name: /^Theme: Dark/ }));
    expect(usePreferencesStore.getState().theme).toBe("LIGHT");
  });
});
