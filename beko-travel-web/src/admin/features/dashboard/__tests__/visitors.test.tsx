import { screen, within } from "@testing-library/react";
import { renderApp } from "@admin/test/renderApp";

describe("website visitors on the admin dashboard", () => {
  it("shows today, the last 10 days, the last 30 days and the countries", async () => {
    renderApp("/dashboard", { as: "ADMIN" });

    const card = await screen.findByRole("region", { name: "Website visitors" });
    expect(await within(card).findByTestId("visits-today")).toHaveTextContent("10");
    // 1 + 2 + … + 10
    expect(within(card).getByTestId("visits-last10")).toHaveTextContent("55");
    expect(within(card).getByTestId("visits-last30")).toHaveTextContent("120");
    expect(within(card).getByText(/Albania/)).toBeInTheDocument();
    expect(within(card).getByText(/Italy/)).toBeInTheDocument();
    expect(within(card).getByText("Unknown")).toBeInTheDocument();
    expect(within(card).getByText("Phone")).toBeInTheDocument();
  });

  it("is not shown to store managers", async () => {
    renderApp("/dashboard", { as: "STORE_MANAGER" });
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("region", { name: "Website visitors" })).not.toBeInTheDocument();
  });
});
