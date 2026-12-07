import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { API, journeySummary } from "@admin/test/fixtures";
import { renderApp } from "@admin/test/renderApp";
import { ok, page, server } from "@admin/test/server";

describe("journey search and details", () => {
  it("searches and displays results with backend-provided currency", async () => {
    let lastQuery = "";
    server.use(
      http.get(`${API}/journeys`, ({ request }) => {
        lastQuery = new URL(request.url).search;
        return ok(page([journeySummary]));
      }),
    );
    const { user } = renderApp("/journeys", { as: "USER" });
    await user.type(await screen.findByLabelText("From"), "Tirana");
    await user.type(screen.getByLabelText("To"), "Rome");
    await user.click(screen.getByRole("button", { name: "Search" }));

    const card = await screen.findByRole("article", { name: "Tirana → Rome" });
    expect(within(card).getByText("€45.00")).toBeInTheDocument();
    expect(within(card).getByText("3 seats available")).toBeInTheDocument();
    expect(screen.getByText("1 journey found")).toBeInTheDocument();
    await waitFor(() => expect(lastQuery).toContain("origin=Tirana"));
    expect(lastQuery).toContain("destination=Rome");
  });

  it("shows an empty state when nothing matches", async () => {
    server.use(
      http.get(`${API}/journeys`, () =>
        HttpResponse.json({
          success: true,
          data: { items: [], page: 0, size: 10, totalElements: 0, totalPages: 0 },
        }),
      ),
    );
    renderApp("/journeys", { as: "USER" });
    expect(await screen.findByText("No journeys match your search.")).toBeInTheDocument();
  });

  it("shows journey details with stops", async () => {
    renderApp("/journeys/journey-1", { as: "USER" });
    expect(await screen.findByText("Durrës Port")).toBeInTheDocument();
    expect(screen.getByText("Beko Express · Standard")).toBeInTheDocument();
  });

  it("shows a not-found error for an unknown journey", async () => {
    renderApp("/journeys/unknown", { as: "USER" });
    expect(await screen.findByText("This journey does not exist.")).toBeInTheDocument();
  });

  it("lets the user select only seats the backend reports as available", async () => {
    const { user } = renderApp("/journeys/journey-1", { as: "USER" });
    const seat1A = await screen.findByRole("button", { name: "Seat 1A, Available" });
    const seat1C = screen.getByRole("button", { name: "Seat 1C, Reserved" });
    expect(seat1C).toBeDisabled();

    await user.click(seat1A);
    expect(screen.getByRole("button", { name: "Seat 1A, Selected" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("Selected seat: 1A")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Seat 1A, Selected" }));
    expect(screen.getByText("Select one or more available seats.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });
});
