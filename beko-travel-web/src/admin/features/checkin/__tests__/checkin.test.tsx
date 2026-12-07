import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { API, makeReservation } from "@admin/test/fixtures";
import { renderApp } from "@admin/test/renderApp";
import { fail, ok, server } from "@admin/test/server";
import type { CheckIn } from "@admin/types/api";

function checkInState(checkedIn: boolean): CheckIn {
  const r = makeReservation();
  return {
    ticketNumber: "TKT-20261001-000123",
    reservationNumber: r.reservationNumber,
    ticketStatus: checkedIn ? "USED" : "ACTIVE",
    reservationStatus: "CONFIRMED",
    checkInStatus: checkedIn ? "CHECKED_IN" : null,
    checkInId: checkedIn ? "c1" : null,
    checkedInAt: checkedIn ? new Date().toISOString() : null,
    checkedInBy: checkedIn ? "u-manager" : null,
    journey: r.journey,
    passengers: r.passengers,
  };
}

describe("check-in", () => {
  it("looks up a ticket and checks the passenger in", async () => {
    let checkedIn = false;
    server.use(
      http.get(`${API}/checkins/:ticket`, () => ok(checkInState(checkedIn))),
      http.post(`${API}/checkins`, () => {
        checkedIn = true;
        return ok(checkInState(true), 201);
      }),
    );
    const { user } = renderApp("/check-in", { as: "STORE_MANAGER" });
    await user.type(
      await screen.findByLabelText("Reservation / ticket number"),
      "tkt-20261001-000123",
    );
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText(/John Doe/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Check in" }));
    expect(await screen.findByText("Checked in successfully")).toBeInTheDocument();
    expect(screen.getByText(/Checked in at/)).toBeInTheDocument();
  });

  it("shows the backend reason when check-in is refused", async () => {
    server.use(
      http.get(`${API}/checkins/:ticket`, () => ok(checkInState(false))),
      http.post(`${API}/checkins`, () => fail(422, "CHECKIN_NOT_ALLOWED")),
    );
    const { user } = renderApp("/check-in", { as: "STORE_MANAGER" });
    await user.type(
      await screen.findByLabelText("Reservation / ticket number"),
      "TKT-20261001-000123",
    );
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(await screen.findByRole("button", { name: "Check in" }));
    const toast = await screen.findByText("Check-in is not open for this ticket right now.");
    expect(
      within(toast.closest(".toast") as HTMLElement).getByRole("button", { name: "Dismiss" }),
    ).toBeInTheDocument();
  });

  it("is not available to customers", async () => {
    renderApp("/check-in", { as: "USER" });
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
  });
});
