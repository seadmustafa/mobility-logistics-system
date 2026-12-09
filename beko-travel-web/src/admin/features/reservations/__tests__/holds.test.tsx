import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { API, db, makeHold } from "@admin/test/fixtures";
import { renderApp } from "@admin/test/renderApp";
import { fail, server } from "@admin/test/server";

describe("website holds (staff)", () => {
  it("shows who booked, with a WhatsApp link, and confirms the hold into a ticket", async () => {
    db.reservations = [makeHold()];
    const { user } = renderApp("/reservations/res-hold", { as: "STORE_MANAGER" });

    const panel = await screen.findByRole("region", { name: "Website booking" });
    expect(within(panel).getByText("Waiting for confirmation")).toBeInTheDocument();
    expect(within(panel).getByText(/Seats held until/)).toBeInTheDocument();
    expect(within(panel).getByText("Arta Hoxha")).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
      "href",
      "https://wa.me/355691112233",
    );
    expect(within(panel).getByText("Minors: Besa Hoxha")).toBeInTheDocument();
    // The passenger's own trip, not the route's ends.
    expect(document.querySelector(".route-label")).toHaveTextContent(/^Shkodër.*Milano$/);
    // No ticket before confirmation.
    expect(screen.queryByRole("button", { name: "View ticket" })).not.toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Confirm booking" }));

    expect(await screen.findByText(/Booking confirmed/)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "View ticket" })).toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Confirm booking" }),
    ).not.toBeInTheDocument();
    expect(db.reservations[0]?.status).toBe("CONFIRMED");
  });

  it("extends a hold", async () => {
    db.reservations = [makeHold()];
    const { user } = renderApp("/reservations/res-hold", { as: "ADMIN" });
    await user.click(await screen.findByRole("button", { name: "Extend hold" }));
    expect(await screen.findByText(/Hold extended until/)).toBeInTheDocument();
  });

  it("releases the seats after confirmation in a dialog", async () => {
    db.reservations = [makeHold()];
    const { user } = renderApp("/reservations/res-hold", { as: "ADMIN" });
    await user.click(await screen.findByRole("button", { name: "Release seats" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Release these seats?" });
    await user.click(within(dialog).getByRole("button", { name: "Release seats" }));
    expect(await screen.findByText("Seats released.")).toBeInTheDocument();
    expect(db.reservations[0]?.status).toBe("CANCELLED");
  });

  it("explains a backend refusal, e.g. a hold that expired meanwhile", async () => {
    db.reservations = [makeHold()];
    server.use(
      http.post(`${API}/reservations/:id/confirm`, () => fail(422, "RESERVATION_HOLD_EXPIRED")),
    );
    const { user } = renderApp("/reservations/res-hold", { as: "ADMIN" });
    await user.click(await screen.findByRole("button", { name: "Confirm booking" }));
    expect(
      await screen.findByText("The hold has expired and the seats were released."),
    ).toBeInTheDocument();
  });

  it("customers cannot manage holds", async () => {
    db.reservations = [makeHold({ userId: "u-user" })];
    renderApp("/reservations/res-hold", { as: "USER" });
    expect(await screen.findByRole("region", { name: "Website booking" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirm booking" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Extend hold" })).not.toBeInTheDocument();
  });

  it("lists holds with the customer and the hold time, filtered from the dashboard", async () => {
    db.reservations = [makeHold()];
    const { user } = renderApp("/dashboard", { as: "STORE_MANAGER" });
    await user.click(
      await screen.findByRole("link", {
        name: "Show website bookings waiting for confirmation",
      }),
    );
    // The dashboard has its own holds table: wait for the reservation list page first.
    expect(await screen.findByLabelText("Status")).toHaveValue("PENDING");
    const table = await screen.findByRole("table");
    expect(within(table).getByText("Arta Hoxha")).toBeInTheDocument();
    expect(within(table).getByText(/^until /)).toBeInTheDocument();
  });
});
