import { screen, within } from "@testing-library/react";
import { renderApp } from "@admin/test/renderApp";

function navLinks() {
  const aside = screen.getByRole("complementary", { name: "Main navigation" });
  return within(within(aside).getByRole("navigation"))
    .getAllByRole("link")
    .map((a) => a.textContent);
}

describe("role-based UI", () => {
  it("USER sees customer navigation only", async () => {
    renderApp("/dashboard", { as: "USER" });
    await screen.findByRole("heading", { name: "Welcome back, John" });
    expect(navLinks()).toEqual(["Dashboard", "Search Journeys", "My Reservations", "Settings"]);
  });

  it("USER cannot open management (forbidden page)", async () => {
    renderApp("/management", { as: "USER" });
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Users" })).not.toBeInTheDocument();
  });

  it("STORE_MANAGER gets operations navigation but no management", async () => {
    renderApp("/dashboard", { as: "STORE_MANAGER" });
    await screen.findByRole("heading", { name: "Welcome back, Marco" });
    expect(navLinks()).toEqual([
      "Dashboard",
      "Journeys",
      "Reservations",
      "Shipments",
      "Check-in",
      "Reports",
      "Settings",
    ]);
  });

  it("USER cannot open shipments", async () => {
    renderApp("/shipments", { as: "USER" });
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
  });

  it("STORE_MANAGER cannot open management", async () => {
    renderApp("/management", { as: "STORE_MANAGER" });
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
  });

  it("ADMIN can access management tabs", async () => {
    renderApp("/management", { as: "ADMIN" });
    for (const tab of ["Users", "Stores", "Buses", "Routes", "Journeys"]) {
      expect(await screen.findByRole("tab", { name: tab })).toBeInTheDocument();
    }
    expect(await screen.findByText("admin")).toBeInTheDocument();
    expect(navLinks()).toContain("Management");
    expect(navLinks()).toContain("Shipments");
  });

  it("unknown routes show the not-found page", async () => {
    renderApp("/does-not-exist", { as: "USER" });
    expect(await screen.findByText("Page not found")).toBeInTheDocument();
  });
});
