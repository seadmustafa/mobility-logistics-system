import clsx from "clsx";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Skeleton } from "@admin/components/ui/Skeleton";

/**
 * Panel KPI (DESIGN.md §6): a number, one line on what it means, and, when something needs doing, where to
 * do it. `urgent` marks the card that needs action now; the dashboard orders cards by urgency.
 */
export function KpiCard({
  label,
  value,
  hint,
  action,
  urgent,
  loading,
  to,
  linkLabel,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** Short call to action shown after the hint ("Review"), for a linked card. */
  action?: string;
  urgent?: boolean;
  loading?: boolean;
  to?: string;
  /** Accessible name of the whole card when it is a link. */
  linkLabel?: string;
}) {
  const body = (
    <div className={clsx("card kpi-card", urgent && "kpi-urgent")}>
      <p className="kpi-label">{label}</p>
      <p className="kpi-value num">{loading ? <Skeleton width={64} height={34} /> : value}</p>
      {(hint || action) && (
        <p className="kpi-hint">
          {hint}
          {action && <span className="kpi-action">{action}</span>}
        </p>
      )}
    </div>
  );
  return to ? (
    <Link to={to} className="kpi-link" aria-label={linkLabel}>
      {body}
    </Link>
  ) : (
    body
  );
}
