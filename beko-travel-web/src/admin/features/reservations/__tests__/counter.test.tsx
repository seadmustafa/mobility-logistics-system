import { screen, within } from "@testing-library/react";
import { db } from "@admin/test/fixtures";
import { renderApp } from "@admin/test/renderApp";

describe("selling at the counter (staff)", () => {
  it("collects passport, phone, stops and luggage per passenger and sells the ticket directly", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    URL.createObjectURL = vi.fn(() => "blob:ticket");
    URL.revokeObjectURL = vi.fn();
    const { user } = renderApp("/journeys/journey-1", { as: "STORE_MANAGER" });
    expect(await screen.findByRole("heading", { name: "Sell tickets" })).toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "Seat 1A, Available" }));
    await user.click(screen.getByRole("button", { name: "Seat 1B, Available" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    const first = await screen.findByRole("group", { name: "Passenger 1 · Seat 1A" });
    const second = screen.getByRole("group", { name: "Passenger 2 · Seat 1B" });

    // Passport and phone are required at the counter (they are printed on the ticket).
    await user.click(screen.getByRole("button", { name: "Review booking" }));
    expect(await within(first).findAllByText("This field is required.")).toHaveLength(4);

    await user.type(within(first).getByLabelText(/^First name/), "Ana");
    await user.type(within(first).getByLabelText(/^Last name/), "Hoxha");
    await user.type(within(first).getByLabelText(/^Passport number/), "ab1234567");
    await user.type(within(first).getByLabelText(/^Phone/), "+355 69 111 2222");
    await user.type(within(first).getByLabelText(/^Extra luggage/), "10");
    // Tirana → Rome: Rome's fare €70; 10 kg on the Italy line × €1.50 = €15.
    expect(within(first).getByTestId("price-0")).toHaveTextContent("Fare: €70.00");
    expect(within(first).getByTestId("price-0")).toHaveTextContent("Extra luggage 10 kg: €15.00");

    await user.type(within(second).getByLabelText(/^First name/), "Ben");
    await user.type(within(second).getByLabelText(/^Last name/), "Hoxha");
    await user.type(within(second).getByLabelText(/^Passport number/), "AB7654321");
    await user.type(within(second).getByLabelText(/^Phone/), "+355 69 333 4444");
    // Ben only travels inside Albania: the journey price.
    await user.selectOptions(within(second).getByLabelText("Drop-off stop"), "stop-dur");
    expect(within(second).getByTestId("price-1")).toHaveTextContent("Fare: €45.00");
    // Wrong order is refused.
    await user.selectOptions(within(second).getByLabelText("Boarding stop"), "stop-rom");
    await user.click(screen.getByRole("button", { name: "Review booking" }));
    expect(
      await within(second).findByText("The drop-off stop must come after the boarding stop."),
    ).toBeInTheDocument();
    await user.selectOptions(within(second).getByLabelText("Boarding stop"), "stop-tir");
    await user.click(screen.getByRole("button", { name: "Review booking" }));

    await screen.findByRole("heading", { name: "Reservation summary" });
    const summary = screen.getByRole("list", { name: "Passengers" });
    expect(within(summary).getByText(/AB1234567/)).toBeInTheDocument();
    expect(within(summary).getByText(/Tirana → Durrës/)).toBeInTheDocument();
    expect(within(summary).getByText("€130.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sell · cash" }));
    expect(await screen.findByRole("heading", { name: "Ticket sold" })).toBeInTheDocument();
    expect(screen.getByText("1/2026/tc123tc123")).toBeInTheDocument();

    const sold = db.reservations[0];
    expect(sold?.totalAmount).toBe(130);
    expect(sold?.passengers[0]?.passportNumber).toBe("AB1234567");
    expect(sold?.passengers[1]?.dropOffStop?.city).toBe("Durrës");
    expect(db.receipts[sold?.id ?? ""]?.paymentMethod).toBe("CASH");

    await user.click(screen.getByRole("button", { name: "Print ticket (PDF)" }));
    await vi.waitFor(() => expect(open).toHaveBeenCalledWith("blob:ticket", "_blank", "noopener"));
    open.mockRestore();
  });

  it("can still only reserve (the customer pays later)", async () => {
    const { user } = renderApp("/journeys/journey-1", { as: "STORE_MANAGER" });
    await user.click(await screen.findByRole("button", { name: "Seat 1A, Available" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    const first = await screen.findByRole("group", { name: "Passenger 1 · Seat 1A" });
    await user.type(within(first).getByLabelText(/^First name/), "Ana");
    await user.type(within(first).getByLabelText(/^Last name/), "Hoxha");
    await user.type(within(first).getByLabelText(/^Passport number/), "AB1234567");
    await user.type(within(first).getByLabelText(/^Phone/), "+355691112222");
    await user.click(screen.getByRole("button", { name: "Review booking" }));
    await user.click(await screen.findByRole("button", { name: "Reserve only" }));
    expect(
      await screen.findByRole("heading", { name: "Reservation confirmed" }),
    ).toBeInTheDocument();
    expect(db.receipts).toEqual({});
  });
});
