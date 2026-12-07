import clsx from "clsx";
import { Fragment, useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { JourneySeat, SeatAvailabilityStatus } from "@admin/types/api";

export type SeatViewStatus = "AVAILABLE" | "SELECTED" | "RESERVED" | "BLOCKED";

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

/**
 * Seat layout rendered purely from backend data (rows/columns/positions). The UI never decides that a
 * seat is free: only seats the backend reports as AVAILABLE can be selected.
 */
export function SeatMap({
  seats,
  selectedIds,
  onToggle,
  maxSelectable = 10,
  readOnly,
}: SeatMapProps) {
  const { t } = useTranslation("journeys");

  const { rows, columns, byPosition, aisleAfter } = useMemo(() => {
    const map = new Map<string, JourneySeat>();
    let maxRow = 0;
    let maxCol = 0;
    seats.forEach((s) => {
      map.set(`${s.rowNumber}:${s.columnNumber}`, s);
      maxRow = Math.max(maxRow, s.rowNumber);
      maxCol = Math.max(maxCol, s.columnNumber);
    });
    // An aisle runs between two adjacent columns whose seats are both AISLE seats.
    let aisle: number | null = null;
    for (let c = 1; c < maxCol && aisle === null; c++) {
      const left = seats.find((s) => s.columnNumber === c);
      const right = seats.find((s) => s.columnNumber === c + 1);
      if (left?.position === "AISLE" && right?.position === "AISLE") aisle = c;
    }
    return { rows: maxRow, columns: maxCol, byPosition: map, aisleAfter: aisle };
  }, [seats]);

  const selectedCount = selectedIds.length;
  const template = Array.from({ length: columns }, (_, i) =>
    aisleAfter === i + 1 ? "var(--seat-size) var(--aisle-size)" : "var(--seat-size)",
  ).join(" ");

  return (
    <div className="seatmap-wrap">
      <div className="seatmap" role="group" aria-label={t("seatMap.label")}>
        <div className="seatmap-driver" aria-hidden="true">
          {t("seatMap.driver")}
        </div>
        <div className="seatmap-grid" style={{ gridTemplateColumns: template }}>
          {Array.from({ length: rows }, (_, r) => (
            <Fragment key={r}>
              {Array.from({ length: columns }, (_, c) => {
                const seat = byPosition.get(`${r + 1}:${c + 1}`);
                const gap =
                  aisleAfter === c + 1 ? <span key={`aisle-${r}-${c}`} aria-hidden="true" /> : null;
                if (!seat) {
                  return (
                    <Fragment key={`${r}-${c}`}>
                      <span className="seat seat-empty" aria-hidden="true" />
                      {gap}
                    </Fragment>
                  );
                }
                const selected = selectedIds.includes(seat.seatId);
                const status = viewStatus(seat.status, selected);
                const limitReached = !selected && selectedCount >= maxSelectable;
                const selectable = !readOnly && seat.status === "AVAILABLE" && !limitReached;
                return (
                  <Fragment key={seat.seatId}>
                    <button
                      type="button"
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
                    {gap}
                  </Fragment>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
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
