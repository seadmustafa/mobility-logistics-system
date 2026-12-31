import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BOOKABLE_DESTINATIONS } from "@/lib/booking-data";
import { DESTINATION_POSTCARDS } from "@/lib/destinations";
import { I18nProvider } from "@/lib/i18n";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, search }: { children: React.ReactNode; search?: { dest?: string } }) => (
    <a href={`/book?dest=${search?.dest ?? ""}`}>{children}</a>
  ),
}));

import { TravelPostcardCarousel } from "@/components/beko/TravelPostcardCarousel";

describe("destination postcards", () => {
  it("are exactly the stops the coaches serve abroad, in route order", () => {
    expect(DESTINATION_POSTCARDS.map((d) => d.code)).toEqual(
      BOOKABLE_DESTINATIONS.map((d) => d.code),
    );
    for (const d of DESTINATION_POSTCARDS) {
      expect(d.image.src).toMatch(/^https:\/\/(upload\.wikimedia\.org|images\.unsplash\.com)\//);
      expect(d.image.srcSet).toContain(" 2x");
      expect(d.tagline.en).not.toBe("");
    }
  });

  it("shows the fare and links the booking to the city", async () => {
    localStorage.setItem("beko-lang", "en");
    render(
      <I18nProvider>
        <TravelPostcardCarousel />
      </I18nProvider>,
    );
    // Italy line first, centred on the middle stop; navigate to the first one (Trieste, €60).
    fireEvent.click(screen.getByRole("button", { name: "Trieste" }));
    expect(await screen.findByRole("heading", { name: "Trieste" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /book now/i })).toHaveAttribute(
      "href",
      "/book?dest=TRS",
    );

    fireEvent.click(screen.getByRole("tab", { name: /france/i }));
    fireEvent.click(screen.getByRole("button", { name: "Geneva" }));
    expect(await screen.findByRole("heading", { name: "Geneva" })).toBeInTheDocument();
    expect(screen.getAllByText("€120").length).toBeGreaterThan(0);
  });
});
