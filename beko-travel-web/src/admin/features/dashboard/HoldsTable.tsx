import clsx from "clsx";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { toast } from "@admin/components/feedback/toastStore";
import { Button } from "@admin/components/ui/Button";
import { Card } from "@admin/components/ui/Card";
import { Table, type Column } from "@admin/components/ui/Table";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";
import { canManageHold, tripEnds, whatsappChatUrl } from "@admin/features/reservations/mappers";
import { useConfirmReservation } from "@admin/features/reservations/queries";
import { useLocale } from "@admin/hooks/useLocale";
import type { ReservationSummary } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { minutesLeft, usePendingHolds } from "./dashboardQueries";

const SHOWN = 6;

/** Re-renders every 30 s so the hold countdowns stay current (they tick without animation). */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

function countdown(minutes: number): string {
  if (!Number.isFinite(minutes)) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
}

/**
 * The one list on the dashboard that needs action: website bookings waiting for the customer's WhatsApp
 * confirmation, soonest departure first, with a reply link and the confirm button.
 */
export function HoldsTable() {
  const { t } = useTranslation(["dashboard", "reservations", "common"]);
  const fmt = useLocale();
  const { user } = useAuth();
  const now = useNow();
  const holds = usePendingHolds();
  const confirm = useConfirmReservation();

  const onConfirm = (r: ReservationSummary) =>
    confirm.mutate(r.id, {
      onSuccess: () => toast.success(t("holds.confirmed", { number: r.reservationNumber })),
      onError: (error) => toast.error(errorMessage(error, t)),
    });

  const columns: Column<ReservationSummary>[] = [
    {
      key: "customer",
      header: t("holds.customer"),
      render: (r) => (
        <div className="cell-stack">
          <Link to={PATHS.reservation(r.id)} className="cell-strong">
            {r.contact?.name ?? r.reservationNumber}
          </Link>
          <span className="num-plain muted">{r.contact?.phone ?? "—"}</span>
        </div>
      ),
    },
    {
      key: "trip",
      header: t("holds.trip"),
      render: (r) => {
        const { origin, destination } = tripEnds(r);
        return (
          <span>
            {origin} → {destination}
          </span>
        );
      },
    },
    {
      key: "departure",
      header: t("holds.departure"),
      render: (r) => (
        <div className="cell-stack">
          <span>
            {fmt.date(r.journey.departureTime)},{" "}
            <b className="num">{fmt.time(r.journey.departureTime)}</b>
          </span>
          <span className="muted small">{t("holds.lineDeparts", { city: r.journey.origin })}</span>
        </div>
      ),
    },
    {
      key: "total",
      header: t("holds.total"),
      align: "right",
      render: (r) => <span className="num">{fmt.currency(r.totalAmount, r.currency)}</span>,
    },
    {
      key: "expires",
      header: t("holds.expires"),
      render: (r) => {
        const left = minutesLeft(r.expiresAt, now);
        return (
          <span className={clsx("pill-wait num", left < 30 && "pill-hot")}>{countdown(left)}</span>
        );
      },
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("holds.actions")}</span>,
      align: "right",
      render: (r) => {
        const chat = whatsappChatUrl(r.contact?.phone);
        return (
          <div className="row-actions">
            {chat && (
              <a
                className="btn btn-secondary btn-sm"
                href={chat}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={14} aria-hidden="true" /> {t("holds.whatsapp")}
              </a>
            )}
            {canManageHold(r, user) ? (
              <Button
                size="sm"
                variant="primary"
                icon={<CheckCircle2 size={14} />}
                onClick={() => onConfirm(r)}
                disabled={confirm.isPending}
                aria-label={t("holds.confirmFor", { name: r.contact?.name ?? r.reservationNumber })}
              >
                {t("holds.confirm")}
              </Button>
            ) : (
              <Link to={PATHS.reservation(r.id)} className="btn btn-secondary btn-sm">
                {t("holds.open")}
              </Link>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <Card
      title={t("holds.title")}
      padded={false}
      className="dash-section"
      actions={
        <Link to={`${PATHS.reservations}?status=PENDING`} className="card-link">
          {t("holds.all")} <ArrowRight size={14} aria-hidden="true" />
        </Link>
      }
    >
      <QueryState
        query={holds}
        isEmpty={(d) => d.items.length === 0}
        empty={<EmptyState title={t("holds.empty")} />}
      >
        {(data) => (
          <Table
            columns={columns}
            rows={data.items.slice(0, SHOWN)}
            rowKey={(r) => r.id}
            caption={t("holds.title")}
            mobileLabels={{ actions: "" }}
          />
        )}
      </QueryState>
    </Card>
  );
}
