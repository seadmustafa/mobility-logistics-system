import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/lib/i18n";
import type { Trip } from "@/lib/booking-types";
import { addDays, monthGrid, TripDatePicker, todayInAlbania } from "./TripDatePicker";

function trip(day: string, price = 60, seats = 17): Trip {
  return {
    id: `j-${day}`,
    routeId: "it-outbound",
    serviceDate: day,
    departureTime: `${day}T17:00:00Z`,
    arrivalTime: `${addDays(day, 2)}T03:35:00Z`,
    boardingTime: `${day}T17:00:00Z`,
    dropOffTime: null,
    capacityRemaining: seats,
    price,
    currency: "EUR",
  };
}

function renderPicker(trips: Trip[], selectedDate: string, onSelectDate = vi.fn()) {
  localStorage.setItem("beko-lang", "en");
  render(
    <I18nProvider>
      <TripDatePicker
        trips={trips}
        passengerCount={2}
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
      />
    </I18nProvider>,
  );
  return onSelectDate;
}

describe("TripDatePicker", () => {
  const day = addDays(todayInAlbania(), 10);

  it("shows the chosen day with the day before and after, each with its fare", () => {
    const select = renderPicker(
      [trip(addDays(day, -1)), trip(day), trip(addDays(day, 1), 60, 1)],
      day,
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(within(tabs[0]).getByText("€60")).toBeInTheDocument();
    expect(within(tabs[1]).getByText("€60")).toBeInTheDocument();
    // One seat left but two travellers: no fare offered that day.
    expect(within(tabs[2]).getByText("—")).toBeInTheDocument();

    fireEvent.click(tabs[0]);
    expect(select).toHaveBeenCalledWith(addDays(day, -1));
  });

  it("opens a month calendar where only days with departures can be picked", () => {
    const select = renderPicker([trip(day), trip(addDays(day, 3), 70)], day);
    fireEvent.click(screen.getByRole("button", { name: /see monthly dates/i }));
    const grid = screen.getByRole("grid");
    const enabled = within(grid)
      .getAllByRole("button")
      .filter((b) => !(b as HTMLButtonElement).disabled);
    expect(enabled.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(enabled[enabled.length - 1]);
    expect(select).toHaveBeenCalled();
  });

  it("builds month grids starting on Monday", () => {
    const december = monthGrid("2026-12"); // 1 December 2026 is a Tuesday
    expect(december.slice(0, 2)).toEqual([null, "2026-12-01"]);
    expect(december.length % 7).toBe(0);
    expect(december.filter(Boolean)).toHaveLength(31);
  });
});
