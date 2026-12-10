import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/lib/i18n";
import { ShippingCalculator } from "@/components/beko/shipping-calculator";
import { server } from "@/admin/test/server";

function renderCalculator() {
  localStorage.setItem("beko-lang", "en");
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider>
        <ShippingCalculator />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("shipping calculator (website)", () => {
  it("prices by the kilo on the line of the destination and sends the request", async () => {
    let sent: Record<string, unknown> | undefined;
    server.use(
      http.post(`${window.location.origin}/api/v1/public/shipments`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            success: true,
            data: {
              shipmentNumber: "SHP-20261210-000007",
              status: "REQUESTED",
              lineCountry: "FR",
              weightKg: 12.5,
              ratePerKg: 2,
              amount: 25,
              currency: "EUR",
            },
          },
          { status: 201 },
        );
      }),
    );
    const user = userEvent.setup();
    renderCalculator();
    const estimate = screen.getByTestId("shipping-estimate");

    await user.type(screen.getByLabelText("First name"), "Arta");
    await user.type(screen.getByLabelText("Last name"), "Hoxha");
    await user.type(screen.getByLabelText("Passport number"), "BA1234567");
    await user.type(screen.getByLabelText("Phone (WhatsApp)"), "+355 69 123 4567");
    await user.type(screen.getByLabelText("Weight (kg)"), "12.5");
    await user.selectOptions(screen.getByLabelText("Destination"), "Milano");
    expect(estimate).toHaveTextContent("€18.75");
    await user.selectOptions(screen.getByLabelText("Destination"), "Lyon");
    expect(estimate).toHaveTextContent("€25.00");
    await user.type(screen.getByLabelText("Description"), "2 suitcases");

    await user.click(within(estimate).getByRole("button", { name: "Send request" }));
    expect(await screen.findByRole("heading", { name: "Request sent!" })).toBeInTheDocument();
    expect(screen.getAllByText(/SHP-20261210-000007/).length).toBeGreaterThan(0);
    expect(sent).toMatchObject({
      originCity: "Shkodër",
      originCountry: "AL",
      destinationCity: "Lyon",
      destinationCountry: "FR",
      weightKg: 12.5,
      passportNumber: "BA1234567",
    });
    expect(screen.getByRole("link", { name: /Confirm on WhatsApp/ })).toHaveAttribute(
      "href",
      expect.stringContaining("wa.me/355697100900?text="),
    );
  });

  it("does not send an incomplete request", async () => {
    const user = userEvent.setup();
    renderCalculator();
    await user.type(screen.getByLabelText("Phone (WhatsApp)"), "069123");
    await user.click(screen.getByRole("button", { name: "Send request" }));
    expect(screen.getByText(/with its country code/)).toBeInTheDocument();
    expect(screen.getByText(/Enter the weight in kg/)).toBeInTheDocument();
  });
});
