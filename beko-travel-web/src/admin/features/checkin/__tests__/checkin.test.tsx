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

  it("opens from the ticket's QR code link and checks the passenger in with the signed code", async () => {
    let sent: unknown;
    server.use(
      http.get(`${API}/checkins/:ticket`, ({ params }) =>
        params.ticket === "TKT-20261001-000123"
          ? ok(checkInState(false))
          : fail(404, "TICKET_NOT_FOUND"),
      ),
      http.post(`${API}/checkins`, async ({ request }) => {
        sent = await request.json();
        return ok(checkInState(true), 201);
      }),
    );
    const { user } = renderApp(
      `/check-in?qr=${encodeURIComponent("TKT-20261001-000123.c2lnbmF0dXJl")}`,
      { as: "STORE_MANAGER" },
    );
    expect(await screen.findByText(/John Doe/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Check in" }));
    expect(await screen.findByText("Checked in successfully")).toBeInTheDocument();
    expect(sent).toEqual({ qrPayload: "TKT-20261001-000123.c2lnbmF0dXJl" });
  });

  it("accepts the scanned link and explains when the camera is not available", async () => {
    const { qrFromLink, classifyInput } = await import("@admin/features/checkin/useCheckIn");
    const link = "https://beko.example/admin/check-in?qr=TKT-20261001-000123.abc%2D_x";
    expect(qrFromLink(link)).toBe("TKT-20261001-000123.abc-_x");
    expect(classifyInput(link)).toEqual({ kind: "qr", value: "TKT-20261001-000123.abc-_x" });

    const { user } = renderApp("/check-in", { as: "STORE_MANAGER" });
    await user.click(await screen.findByRole("button", { name: "Scan QR" }));
    expect(await screen.findByText(/cannot use the camera/)).toBeInTheDocument();
  });

  it("is not available to customers", async () => {
    renderApp("/check-in", { as: "USER" });
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
  });
});
