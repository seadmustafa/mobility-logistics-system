import { Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { Button } from "@admin/components/ui/Button";
import { useLocale } from "@admin/hooks/useLocale";
import type { Ticket } from "@admin/types/api";
import { fullName } from "@admin/utils/format";

/** Responsive, printable digital ticket. The QR encodes only the signed ticket reference. */
/** Same as the printed ticket: a link to the check-in page, so any phone camera opens the check-in. */
function checkInLink(payload: string): string {
  return `${window.location.origin}/admin/check-in?qr=${encodeURIComponent(payload)}`;
}

export function TicketView({ ticket }: { ticket: Ticket }) {
  const { t } = useTranslation(["reservations", "common"]);
  const fmt = useLocale();
  const inactive = ticket.status !== "ACTIVE";
  return (
    <section id="ticket" className="ticket-section stack" aria-labelledby="ticket-title">
      <div className="row-between no-print">
        <h2 id="ticket-title">{t("ticket")}</h2>
        <Button variant="secondary" icon={<Printer size={16} />} onClick={() => window.print()}>
          {t("printTicket")}
        </Button>
      </div>
      <article className="ticket" aria-label={t("ticketFor", { number: ticket.reservationNumber })}>
        <header className="ticket-header">
          <span className="ticket-brand">{t("common:appName")}</span>
          <StatusBadge status={ticket.status} />
        </header>
        <p className="mono ticket-number">{ticket.reservationNumber}</p>
        <div className="ticket-route">
          <div>
            <p className="ticket-city">{ticket.journey.origin}</p>
            <p className="ticket-time">{fmt.time(ticket.journey.departureTime)}</p>
          </div>
          <span className="ticket-arrow" aria-hidden="true">
            →
          </span>
          <div className="ticket-right">
            <p className="ticket-city">{ticket.journey.destination}</p>
            <p className="ticket-time">{fmt.time(ticket.journey.arrivalTime)}</p>
          </div>
        </div>
        <p className="ticket-date">{fmt.longDate(ticket.journey.departureTime)}</p>
        <ul className="ticket-passengers">
          {ticket.passengers.map((p) => (
            <li key={p.id} className="row-between">
              <span>
                <span className="muted">{t("passenger")}: </span>
                {fullName(p)}
              </span>
              <span>
                <span className="muted">{t("seat")}: </span>
                <strong>{p.seatNumber}</strong>
              </span>
            </li>
          ))}
        </ul>
        <div className={inactive ? "ticket-qr ticket-qr-void" : "ticket-qr"}>
          <QRCodeSVG
            value={checkInLink(ticket.qrPayload)}
            size={168}
            level="M"
            marginSize={4}
            title={t("qrTitle")}
          />
          <p className="mono small">{ticket.ticketNumber}</p>
          {inactive && <p className="small">{t("ticketNotValid")}</p>}
        </div>
      </article>
    </section>
  );
}
