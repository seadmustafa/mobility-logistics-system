import type { ReactNode } from "react";
import { Skeleton } from "@admin/components/ui/Skeleton";

export function StatCard({
  label,
  value,
  icon,
  loading,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  loading?: boolean;
}) {
  return (
    <div className="card card-padded stat-card">
      {icon && (
        <span className="stat-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <div>
        <p className="muted small">{label}</p>
        <p className="stat-value">{loading ? <Skeleton width={56} height={26} /> : value}</p>
      </div>
    </div>
  );
}
