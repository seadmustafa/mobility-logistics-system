import { useTranslation } from "react-i18next";
import { Badge, type BadgeTone } from "@admin/components/ui/Badge";

const TONES: Record<string, BadgeTone> = {
  ACTIVE: "success",
  CONFIRMED: "success",
  CHECKED_IN: "success",
  COMPLETED: "info",
  SCHEDULED: "info",
  BOARDING: "primary",
  DEPARTED: "neutral",
  USED: "neutral",
  PENDING: "warning",
  MAINTENANCE: "warning",
  LOCKED: "warning",
  NO_SHOW: "warning",
  INACTIVE: "neutral",
  CANCELLED: "danger",
  BLOCKED: "neutral",
};

/** Translated badge for any backend status enum (text, not only color, conveys the status). */
export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  return (
    <Badge tone={TONES[status] ?? "neutral"}>
      {t(`status.${status}`, { defaultValue: status })}
    </Badge>
  );
}
