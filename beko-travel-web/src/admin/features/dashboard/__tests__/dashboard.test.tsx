import { screen, within } from "@testing-library/react";
import { db, makeHold, makeShipment } from "@admin/test/fixtures";
import { renderApp } from "@admin/test/renderApp";

describe("staff dashboard", () => {
  it("puts the website holds first and confirms one from the table", async () => {
    db.reservations = [makeHold()];
    const { user } = renderApp("/dashboard", { as: "ADMIN" });

    const kpi = await screen.findByRole("link", {
      name: "Show website bookings waiting for confirmation",
    });
    expect(await within(kpi).findByText("1")).toBeInTheDocument();

    const holds = await screen.findByRole("region", {
      name: "Website holds waiting for confirmation",
    });
    const row = await within(holds).findByRole("row", { name: /Arta Hoxha/ });
    expect(within(row).getByText(/Shkodër → Milano/)).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
      "href",
      "https://wa.me/355691112233",
    );

    await user.click(
      within(row).getByRole("button", { name: /Confirm the booking of Arta Hoxha/ }),
    );
    expect(await screen.findByText(/confirmed\./)).toBeInTheDocument();
    expect(db.reservations[0]?.status).toBe("CONFIRMED");
  });

  it("names the panel Beko Travel and shows the waiting count next to Reservations", async () => {
    db.reservations = [makeHold()];
    renderApp("/dashboard", { as: "STORE_MANAGER" });
    const nav = await screen.findByRole("complementary", { name: "Main navigation" });
    expect(within(nav).getByRole("img", { name: "Beko Travel" })).toBeInTheDocument();
    const reservations = within(nav).getByRole("link", { name: "Reservations" });
    expect(await within(reservations).findByText("1")).toBeInTheDocument();
  });

  it("offers the everyday actions and the shipment requests waiting", async () => {
    db.shipments = [makeShipment()];
    renderApp("/dashboard", { as: "STORE_MANAGER" });
    const quick = await screen.findByRole("navigation", { name: "Quick actions" });
    expect(within(quick).getByRole("link", { name: /Sell a ticket/ })).toHaveAttribute(
      "href",
      "/journeys",
    );
    expect(within(quick).getByRole("link", { name: /New shipment/ })).toHaveAttribute(
      "href",
      "/shipments?new=1",
    );
    const kpi = await screen.findByRole("link", {
      name: "Show shipment requests from the website",
    });
    expect(await within(kpi).findByText("1")).toBeInTheDocument();
  });

  it("says when nothing is waiting", async () => {
    db.reservations = [];
    renderApp("/dashboard", { as: "ADMIN" });
    expect(
      await screen.findByText("No website bookings are waiting. New ones appear here."),
    ).toBeInTheDocument();
  });
});
