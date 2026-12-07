import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { API, db, makeReservation } from "@admin/test/fixtures";
import { renderApp } from "@admin/test/renderApp";
import { fail, server } from "@admin/test/server";

async function goToSummary(user: ReturnType<typeof renderApp>["user"], seat = "1A") {
  await user.click(await screen.findByRole("button", { name: `Seat ${seat}, Available` }));
  await user.click(screen.getByRole("button", { name: "Continue" }));
  // First passenger is prefilled from the profile (John Doe, john@example.com).
  expect(await screen.findByLabelText(/^First name/)).toHaveValue("John");
  await user.click(screen.getByRole("button", { name: "Review booking" }));
  return screen.findByRole("heading", { name: "Reservation summary" });
}

describe("reservation flow", () => {
  it("validates passenger data with localized messages", async () => {
    const { user } = renderApp("/journeys/journey-1", { as: "USER" });
    await user.click(await screen.findByRole("button", { name: "Seat 1A, Available" }));
    await user.click(screen.getByRole("button", { name: "Seat 1B, Available" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findAllByRole("group", { name: /Passenger \d · Seat/ })).toHaveLength(2);
    const second = screen.getByRole("group", { name: "Passenger 2 · Seat 1B" });
    await user.type(within(second).getByLabelText(/^Email/), "not-an-email");
    await user.type(within(second).getByLabelText(/^Phone/), "abc");
    await user.click(screen.getByRole("button", { name: "Review booking" }));

    expect(await within(second).findAllByText("This field is required.")).toHaveLength(2);
    expect(within(second).getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(within(second).getByText(/Enter a valid phone number/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Reservation summary" })).not.toBeInTheDocument();
  });

  it("shows a summary and confirms a reservation returned by the backend", async () => {
    const { user } = renderApp("/journeys/journey-1", { as: "USER" });
    await goToSummary(user);
    const summary = screen.getByRole("list", { name: "Passengers" });
    expect(within(summary).getByText("John Doe")).toBeInTheDocument();
    expect(within(summary).getByText(/Seat 1A/)).toBeInTheDocument();
    expect(within(summary).getAllByText("€45.00")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Confirm reservation" }));
    expect(
      await screen.findByRole("heading", { name: "Reservation confirmed" }),
    ).toBeInTheDocument();
    expect(screen.getByText("RES-20261001-000123")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View ticket" })).toHaveAttribute(
      "href",
      "/reservations/res-1#ticket",
    );
    expect(db.reservations).toHaveLength(1);
  });

  it("handles a seat conflict: explains, refreshes the seat map and never shows a confirmation", async () => {
    const { user } = renderApp("/journeys/journey-1", { as: "USER" });
    await goToSummary(user, "1A");
    // Another customer takes 1A between selection and confirmation.
    db.seats = db.seats.map((s) => (s.seatNumber === "1A" ? { ...s, status: "RESERVED" } : s));

    await user.click(screen.getByRole("button", { name: "Confirm reservation" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Seat 1A is no longer available.");
    expect(alert).toHaveTextContent("Please select another seat.");
    expect(await screen.findByRole("button", { name: "Seat 1A, Reserved" })).toBeDisabled();
    expect(screen.getByText("Select one or more available seats.")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Reservation confirmed" }),
    ).not.toBeInTheDocument();
    expect(db.reservations).toHaveLength(0);
  });

  it("never shows a confirmation when the backend rejects the reservation for another reason", async () => {
    server.use(
      http.post(`${API}/reservations`, () => fail(422, "JOURNEY_NOT_BOOKABLE", "not bookable")),
    );
    const { user } = renderApp("/journeys/journey-1", { as: "USER" });
    await goToSummary(user);
    await user.click(screen.getByRole("button", { name: "Confirm reservation" }));
    expect(await screen.findByText("This journey can no longer be booked.")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Reservation confirmed" }),
    ).not.toBeInTheDocument();
  });

  it("cancels a reservation after confirmation", async () => {
    db.reservations.push(makeReservation());
    const { user } = renderApp("/reservations/res-1", { as: "USER" });
    await user.click(await screen.findByRole("button", { name: "Cancel reservation" }));

    const dialog = await screen.findByRole("alertdialog", { name: "Cancel this reservation?" });
    expect(within(dialog).getByText(/cannot be undone/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Cancel reservation" }));

    expect(await screen.findByText("Reservation cancelled")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Cancel reservation" })).not.toBeInTheDocument(),
    );
    expect(db.reservations[0]?.status).toBe("CANCELLED");
  });

  it("keeps the reservation when the user dismisses the dialog", async () => {
    db.reservations.push(makeReservation());
    const { user } = renderApp("/reservations/res-1", { as: "USER" });
    await user.click(await screen.findByRole("button", { name: "Cancel reservation" }));
    await user.click(await screen.findByRole("button", { name: "Keep reservation" }));
    expect(db.reservations[0]?.status).toBe("CONFIRMED");
  });

  it("explains backend refusal of a cancellation", async () => {
    db.reservations.push(makeReservation());
    server.use(
      http.post(`${API}/reservations/:id/cancel`, () => fail(422, "CANCELLATION_DEADLINE_PASSED")),
    );
    const { user } = renderApp("/reservations/res-1", { as: "USER" });
    await user.click(await screen.findByRole("button", { name: "Cancel reservation" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel reservation" }));
    expect(await screen.findByText(/cancellation deadline has passed/)).toBeInTheDocument();
  });

  it("renders a ticket with a QR code", async () => {
    db.reservations.push(makeReservation());
    renderApp("/reservations/res-1#ticket", { as: "USER" });
    const ticket = await screen.findByRole("article", {
      name: "Ticket for reservation RES-20261001-000123",
    });
    expect(within(ticket).getByTitle("Ticket QR code")).toBeInTheDocument();
    expect(within(ticket).getByText("TKT-20261001-000123")).toBeInTheDocument();
  });

  it("lists upcoming reservations and shows an empty state for cancelled ones", async () => {
    db.reservations.push(makeReservation());
    const { user } = renderApp("/reservations", { as: "USER" });
    expect(await screen.findByRole("article", { name: "RES-20261001-000123" })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Cancelled" }));
    expect(await screen.findByText("No cancelled reservations.")).toBeInTheDocument();
  });
});
