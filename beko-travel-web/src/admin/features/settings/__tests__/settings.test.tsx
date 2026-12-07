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
    await user.selectOptions(await screen.findByLabelText("Language"), "it");
    expect(await screen.findByRole("button", { name: "Accedi" })).toBeInTheDocument();
  });
});
