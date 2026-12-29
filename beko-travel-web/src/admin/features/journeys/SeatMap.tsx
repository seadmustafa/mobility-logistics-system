import clsx from "clsx";
import { Luggage } from "lucide-react";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { JourneySeat, SeatAvailabilityStatus, SeatPosition } from "@admin/types/api";

export type SeatViewStatus = "AVAILABLE" | "SELECTED" | "RESERVED" | "BLOCKED";

/** What the vehicle drawing needs to know about a seat: where it is. */
interface LayoutSeat {
  rowNumber: number;
  columnNumber: number;
  position: SeatPosition;
}

export interface VanLayout<T extends LayoutSeat> {
  columns: number;
  /** Display column (1-based) of each seat column; an aisle gap shifts the columns after it. */
  displayColumn: (column: number) => number;
  displayColumns: number;
  /** Row 1 is the cab when it has no seat behind the steering wheel (column 1). */
  cab: T[];
  saloon: T[];
  firstSaloonRow: number;
  /** The sliding door: the empty right-hand place of the first saloon row, next to the cab. */
  doorRow: number | null;
}

/**
 * Seen from above with the front on top; left-hand drive: the driver sits front-left. The layout is data from
 * the backend (rows, columns, positions); this only decides where the driver and the door are drawn.
 */
export function vanLayout<T extends LayoutSeat>(seats: T[]): VanLayout<T> {
  const columns = Math.max(1, ...seats.map((s) => s.columnNumber));
  // An aisle gap between two adjacent columns whose seats are both AISLE seats (regular grids).
  let aisleAfter: number | null = null;
  for (let c = 1; c < columns && aisleAfter === null; c++) {
    const left = seats.find((s) => s.columnNumber === c);
    const right = seats.find((s) => s.columnNumber === c + 1);
    if (left?.position === "AISLE" && right?.position === "AISLE") aisleAfter = c;
  }
  const displayColumn = (c: number) => (aisleAfter !== null && c > aisleAfter ? c + 1 : c);
  const hasCab =
    seats.some((s) => s.rowNumber === 1) &&
    !seats.some((s) => s.rowNumber === 1 && s.columnNumber === 1) &&
    seats.some((s) => s.rowNumber > 1);
  const cab = hasCab ? seats.filter((s) => s.rowNumber === 1) : [];
  const saloon = hasCab ? seats.filter((s) => s.rowNumber > 1) : seats;
  const firstSaloonRow = Math.min(...saloon.map((s) => s.rowNumber), Number.MAX_SAFE_INTEGER);
  const doorRow =
    hasCab && !saloon.some((s) => s.rowNumber === firstSaloonRow && s.columnNumber === columns)
      ? firstSaloonRow
      : null;
  return {
    columns,
    displayColumn,
    displayColumns: displayColumn(columns),
    cab,
    saloon,
    firstSaloonRow,
    doorRow,
  };
}

function SteeringWheel() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M12 14.5V21M9.6 11.2 3.4 9.5M14.4 11.2l6.2-1.7" />
    </svg>
  );
}

interface VanSeatsProps<T extends LayoutSeat> {
  seats: T[];
  /** Renders one seat; `style` places it in the drawing and must be passed to the element. */
  renderSeat: (seat: T, style: CSSProperties) => ReactNode;
  label: string;
}

/**
 * The vehicle seen from above: front on top, the driver front-left with the steering wheel, the sliding door
 * on the right and, for a van with a cab, the luggage area at the back. Used by the seat picker and by the
 * seat editor in Management, so both look like the real vehicle.
 */
export function VanSeats<T extends LayoutSeat>({ seats, renderSeat, label }: VanSeatsProps<T>) {
  const { t } = useTranslation("journeys");
  const layout = useMemo(() => vanLayout(seats), [seats]);
  const template = `repeat(${layout.displayColumns}, var(--seat-size))`;
  const place = (seat: T, row: number): CSSProperties => ({
    gridRow: row,
    gridColumn: layout.displayColumn(seat.columnNumber),
  });

  return (
    <div className="seatmap" role="group" aria-label={label}>
      <div className="seatmap-front" aria-hidden="true">
        ▲ {t("seatMap.front")}
      </div>
      <div className="seatmap-van">
        <div className="seatmap-windscreen" aria-hidden="true" />
        <div className="seatmap-grid seatmap-cab" style={{ gridTemplateColumns: template }}>
          <div
            className="seat seatmap-driver"
            style={{ gridRow: 1, gridColumn: 1 }}
            title={t("seatMap.driver")}
          >
            <SteeringWheel />
            <span>{t("seatMap.driver")}</span>
          </div>
          {layout.cab.map((s) => renderSeat(s, place(s, 1)))}
        </div>
        <div className="seatmap-grid" style={{ gridTemplateColumns: template }}>
          {layout.doorRow !== null && (
            <div
              className="seatmap-door"
              style={{
                gridRow: layout.doorRow - layout.firstSaloonRow + 1,
                gridColumn: layout.displayColumn(layout.columns),
              }}
            >
              {t("seatMap.door")}
            </div>
          )}
          {layout.saloon.map((s) =>
            renderSeat(s, place(s, s.rowNumber - layout.firstSaloonRow + 1)),
          )}
        </div>
        {layout.cab.length > 0 && (
          <div className="seatmap-luggage">
            <Luggage aria-hidden="true" />
            {t("seatMap.luggage")}
          </div>
        )}
        <div className="seatmap-rear" aria-hidden="true" />
      </div>
    </div>
  );
}

interface SeatMapProps {
  seats: JourneySeat[];
  selectedIds: string[];
  onToggle: (seat: JourneySeat) => void;
  /** Maximum number of seats that may be selected; further available seats are disabled. */
  maxSelectable?: number;
  readOnly?: boolean;
}

function viewStatus(status: SeatAvailabilityStatus, selected: boolean): SeatViewStatus {
  if (status === "AVAILABLE") return selected ? "SELECTED" : "AVAILABLE";
  if (status === "SELECTED") return "RESERVED";
  return status;
}

/** The seat picker of a departure. Only seats the backend reports as AVAILABLE can be selected. */
export function SeatMap({
  seats,
  selectedIds,
  onToggle,
  maxSelectable = 10,
  readOnly,
}: SeatMapProps) {
  const { t } = useTranslation("journeys");
  const selectedCount = selectedIds.length;

  return (
    <div className="seatmap-wrap">
      <VanSeats
        seats={seats}
        label={t("seatMap.label")}
        renderSeat={(seat, style) => {
          const selected = selectedIds.includes(seat.seatId);
          const status = viewStatus(seat.status, selected);
          const limitReached = !selected && selectedCount >= maxSelectable;
          const selectable = !readOnly && seat.status === "AVAILABLE" && !limitReached;
          return (
            <button
              key={seat.seatId}
              type="button"
              style={style}
              className={clsx("seat", `seat-${status.toLowerCase()}`)}
              aria-pressed={seat.status === "AVAILABLE" ? selected : undefined}
              aria-label={t("seatMap.seatLabel", {
                seat: seat.seatNumber,
                status: t(`seatMap.status.${status}`),
              })}
              title={`${seat.seatNumber} · ${t(`seatMap.status.${status}`)}`}
              disabled={!selectable && !selected}
              onClick={() => (selectable || selected) && !readOnly && onToggle(seat)}
            >
              {seat.seatNumber}
            </button>
          );
        }}
      />
      <ul className="seat-legend" aria-label={t("seatMap.legend")}>
        {(["AVAILABLE", "SELECTED", "RESERVED", "BLOCKED"] as const).map((s) => (
          <li key={s}>
            <span
              className={clsx("seat", "seat-swatch", `seat-${s.toLowerCase()}`)}
              aria-hidden="true"
            />
            {t(`seatMap.status.${s}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}
