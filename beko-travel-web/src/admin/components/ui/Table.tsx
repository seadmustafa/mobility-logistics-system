import clsx from "clsx";
import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  /** Hide in the stacked mobile card layout (e.g. redundant columns). */
  hideOnMobile?: boolean;
  align?: "left" | "right";
}

interface TableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  caption: string;
  /** Plain-text column labels for the mobile card layout. */
  mobileLabels?: Record<string, string>;
}

/**
 * Semantic table on desktop; on narrow screens each row becomes a card (pure CSS, using data-label).
 */
export function Table<T>({ columns, rows, rowKey, caption, mobileLabels }: TableProps<T>) {
  return (
    <div className="table-wrap">
      <table className="table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={clsx(c.align === "right" && "num")}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((c) => (
                <td
                  key={c.key}
                  data-label={
                    mobileLabels?.[c.key] ?? (typeof c.header === "string" ? c.header : "")
                  }
                  className={clsx(c.align === "right" && "num", c.hideOnMobile && "hide-mobile")}
                >
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
