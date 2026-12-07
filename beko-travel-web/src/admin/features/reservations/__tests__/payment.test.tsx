import { screen, within } from "@testing-library/react";
import { db, makeHold } from "@admin/test/fixtures";
import { renderApp } from "@admin/test/renderApp";

describe("payment and fiscal invoice (staff)", () => {
  it("records a cash payment, then shows the invoice and the print button", async () => {
    db.reservations = [
      makeHold({ status: "CONFIRMED", ticketNumber: "TKT-20261001-000200", expiresAt: null }),
    ];
    const { user } = renderApp("/reservations/res-hold", { as: "STORE_MANAGER" });

    const panel = await screen.findByRole("region", { name: "Payment" });
    expect(await within(panel).findByText(/Not paid yet/)).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Paid in cash" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText(/paid by cash/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Paid in cash" }));

    expect(await within(panel).findByText("1/2026/tc123tc123")).toBeInTheDocument();
    expect(within(panel).getByText("Waiting for the tax office (NIVF)")).toBeInTheDocument();
    expect(within(panel).getByText("4CAE04ECB9BBD0BCA9E2C2F0D23D3E94")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Print ticket (PDF)" })).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: /Verify on e-Fiskalizimi/ })).toHaveAttribute(
      "href",
      expect.stringContaining("invoice-check/#/verify?iic=4CAE04"),
    );
    expect(db.receipts["res-hold"]?.paymentMethod).toBe("CASH");
  });

  it("is not offered for a hold that is still waiting for confirmation", async () => {
    db.reservations = [makeHold()];
    renderApp("/reservations/res-hold", { as: "STORE_MANAGER" });
    await screen.findByRole("region", { name: "Website booking" });
    expect(screen.queryByRole("region", { name: "Payment" })).not.toBeInTheDocument();
  });

  it("customers see the payment state but cannot record it", async () => {
    db.reservations = [
      makeHold({ status: "CONFIRMED", ticketNumber: "TKT-1", expiresAt: null, userId: "u-user" }),
    ];
    renderApp("/reservations/res-hold", { as: "USER" });
    const panel = await screen.findByRole("region", { name: "Payment" });
    expect(await within(panel).findByText(/Not paid yet/)).toBeInTheDocument();
    expect(within(panel).queryByRole("button", { name: "Paid in cash" })).not.toBeInTheDocument();
  });
});
