import { vanLayout } from "@admin/features/journeys/SeatMap";
import type { JourneySeat, SeatPosition } from "@admin/types/api";

function seat(n: number, row: number, col: number, position: SeatPosition = "WINDOW"): JourneySeat {
  return {
    seatId: `s${n}`,
    seatNumber: String(n),
    rowNumber: row,
    columnNumber: col,
    position,
    status: n >= 18 ? "BLOCKED" : "AVAILABLE",
  };
}

/** Sprinter Transfer 45 as the backend generates it: cab seat, door on row 2, back row of four. */
function sprinter(): JourneySeat[] {
  const seats = [seat(1, 1, 4), seat(2, 2, 1), seat(3, 2, 2, "AISLE")];
  let n = 4;
  for (let row = 3; row <= 7; row++) {
    seats.push(seat(n++, row, 1), seat(n++, row, 2, "AISLE"), seat(n++, row, 4));
  }
  seats.push(seat(n++, 8, 1), seat(n++, 8, 2, "MIDDLE"), seat(n++, 8, 3, "MIDDLE"), seat(n, 8, 4));
  return seats;
}

describe("vanLayout", () => {
  it("puts seat 1 in the cab next to the driver and the door on the right of the first saloon row", () => {
    const layout = vanLayout(sprinter());
    expect(layout.cab.map((s) => s.seatNumber)).toEqual(["1"]);
    expect(layout.saloon).toHaveLength(21);
    expect(layout.firstSaloonRow).toBe(2);
    expect(layout.doorRow).toBe(2);
    expect(layout.displayColumns).toBe(4);
  });

  it("draws a regular grid without cab or door, with the aisle as a gap", () => {
    const grid = [1, 2].flatMap((row) => [
      seat(row * 10 + 1, row, 1),
      seat(row * 10 + 2, row, 2, "AISLE"),
      seat(row * 10 + 3, row, 3, "AISLE"),
      seat(row * 10 + 4, row, 4),
    ]);
    const layout = vanLayout(grid);
    expect(layout.cab).toHaveLength(0);
    expect(layout.doorRow).toBeNull();
    expect(layout.displayColumns).toBe(5);
    expect(layout.displayColumn(3)).toBe(4);
  });
});
