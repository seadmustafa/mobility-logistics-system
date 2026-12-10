import { screen, within } from "@testing-library/react";
import { db, makeShipment } from "@admin/test/fixtures";
import { renderApp } from "@admin/test/renderApp";

describe("shipments (staff)", () => {
  it("registers a parcel at the counter with the live price by the kilo", async () => {
    const { user } = renderApp("/shipments", { as: "STORE_MANAGER" });
    expect(await screen.findByText("No shipments found.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "New shipment" }));

    const dialog = await screen.findByRole("dialog", { name: "New shipment" });
    await user.type(within(dialog).getByLabelText(/^First name/), "Arta");
    await user.type(within(dialog).getByLabelText(/^Last name/), "Hoxha");
    await user.type(within(dialog).getByLabelText(/^Passport number/), "BA1234567");
    await user.type(within(dialog).getByLabelText(/^Phone/), "+355 69 123 4567");
    await user.selectOptions(within(dialog).getByLabelText(/^To/), "Lyon");
    await user.type(within(dialog).getByLabelText(/^Weight/), "12,5");
    await user.type(within(dialog).getByLabelText(/^Contents/), "Valixhe me rroba");
    // France line: 12.5 kg × €2.00.
    expect(within(dialog).getByTestId("shipment-quote")).toHaveTextContent("Price: €25.00");
    await user.selectOptions(within(dialog).getByLabelText(/^To/), "Milano");
    expect(within(dialog).getByTestId("shipment-quote")).toHaveTextContent("Price: €18.75");
    await user.click(within(dialog).getByRole("button", { name: "Create shipment" }));

    expect(await screen.findByText("SHP-20261210-000001")).toBeInTheDocument();
    expect(db.shipments[0]).toMatchObject({
      originCity: "Shkodër",
      destinationCity: "Milano",
      lineCountry: "IT",
      weightKg: 12.5,
      amount: 18.75,
      senderPassport: "BA1234567",
    });
  });

  it("accepts a website request, takes the payment and moves it along", async () => {
    db.shipments = [makeShipment()];
    const { user } = renderApp("/shipments", { as: "STORE_MANAGER" });
    const row = (await screen.findByText("SHP-20261210-000001")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Requested")).toBeInTheDocument();
    expect(within(row).getByText("€60.00")).toBeInTheDocument();

    await user.click(within(row).getByRole("button", { name: "Card" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Record the payment?" });
    expect(within(dialog).getByText(/€60.00/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Card" }));

    expect(await screen.findByText(/Payment recorded/)).toBeInTheDocument();
    expect(db.shipments[0]?.paid).toBe(true);
    expect(db.shipments[0]?.status).toBe("ACCEPTED");

    const updated = (await screen.findByText(/Paid · 1\/2026/)).closest("tr") as HTMLElement;
    await user.click(within(updated).getByRole("button", { name: "On the way" }));
    await vi.waitFor(() => expect(db.shipments[0]?.status).toBe("IN_TRANSIT"));
    expect(within(updated).queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
  });
});
