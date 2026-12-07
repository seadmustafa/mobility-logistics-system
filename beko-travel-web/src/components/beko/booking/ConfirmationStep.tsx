import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Clock, Copy, CopyCheck, MessageCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatDateTime, formatMoney, whatsappConfirmUrl } from "@/lib/booking-format";
import type { Booking } from "@/lib/booking-types";
import { GlassCard } from "@/components/beko/primitives";

/**
 * Shown right after the seats are held. The main action is the WhatsApp click-to-chat: the customer sends
 * the prepared message, the office confirms the booking in the admin panel before the hold ends.
 */
export function ConfirmationStep({
  booking,
  onBookAnother,
}: {
  booking: Booking;
  onBookAnother: () => void;
}) {
  const { t, lang } = useI18n();
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(booking.reservationNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable — the code is already visible on screen to copy manually
    }
  }

  const from = booking.boardingStop?.city ?? booking.journey.origin;
  const to = booking.dropOffStop?.city ?? booking.journey.destination;

  return (
    <GlassCard hover={false} className="py-10 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[var(--amber)] glow-amber">
        <Clock className="h-8 w-8 text-[oklch(0.18_0.03_30)]" />
      </div>
      <h2 className="mt-6 text-2xl font-bold">{t("wizard.confirm.title")}</h2>
      {booking.expiresAt && (
        <p className="mt-2 text-sm text-muted-foreground" role="status">
          {t("wizard.confirm.holdUntil")}{" "}
          <span className="font-semibold text-foreground">
            {formatDateTime(booking.expiresAt, lang)}
          </span>
        </p>
      )}

      <div className="mx-auto mt-6 max-w-xs">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">
          {t("wizard.confirm.refLabel")}
        </div>
        <button
          type="button"
          onClick={copyCode}
          className="glass mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-mono text-lg font-bold tracking-wider hover:border-[var(--cyan)]/60"
        >
          {booking.reservationNumber}
          {copied ? (
            <CopyCheck className="h-4 w-4 text-[var(--cyan)]" />
          ) : (
            <Copy className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
        <p className="mt-2 text-xs text-muted-foreground">{t("wizard.confirm.saveHint")}</p>
      </div>

      <div className="mx-auto mt-6 max-w-md">
        <a
          href={whatsappConfirmUrl(booking, t, lang)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3.5 text-base font-bold text-[#0b1f12] transition hover:brightness-110"
        >
          <MessageCircle className="h-5 w-5" />
          {t("wizard.confirm.whatsappCta")}
        </a>
        <p className="mt-2 text-xs text-muted-foreground">{t("wizard.confirm.whatsappHint")}</p>
      </div>

      <div className="mx-auto mt-8 max-w-md rounded-xl glass p-5 text-left text-sm">
        <div className="font-semibold">
          {from} → {to}
        </div>
        <div className="text-muted-foreground">
          {formatDateTime(booking.journey.departureTime, lang)}
        </div>
        <ul className="mt-3 grid gap-1">
          {booking.passengers.map((p, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span>
                {p.firstName} {p.lastName}
              </span>
              <span className="text-muted-foreground">
                {t("wizard.confirm.seats")} {p.seatNumber}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-border pt-3 font-semibold">
          <span>{t("wizard.review.total")}</span>
          <span>{formatMoney(booking.totalAmount, booking.currency, lang)}</span>
        </div>
        <div className="text-xs text-muted-foreground">{t("wizard.review.payOnBoard")}</div>
      </div>

      <div className="mx-auto mt-6 max-w-md rounded-xl glass p-5 text-left">
        <h3 className="text-sm font-semibold">{t("wizard.confirm.nextTitle")}</h3>
        <ol className="mt-3 grid gap-3 text-sm text-muted-foreground">
          {[t("wizard.confirm.next1"), t("wizard.confirm.next2"), t("wizard.confirm.next3")].map(
            (line, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--cyan)]/15 text-[11px] font-bold text-[var(--cyan)]">
                  {i + 1}
                </span>
                <span>{line}</span>
              </li>
            ),
          )}
        </ol>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/status"
          search={{ ref: booking.reservationNumber }}
          className="glass rounded-xl px-5 py-2.5 font-medium"
        >
          {t("wizard.confirm.checkStatus")}
        </Link>
        <button
          type="button"
          onClick={onBookAnother}
          className="glass rounded-xl px-5 py-2.5 font-medium"
        >
          {t("wizard.confirm.bookAnother")}
        </button>
      </div>
    </GlassCard>
  );
}
