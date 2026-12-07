import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  Ban,
  CheckCircle2,
  Clock,
  Download,
  MessageCircle,
  Search,
  TimerOff,
  XCircle,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { bookingApi } from "@/lib/booking-api";
import {
  boardingTimeOf,
  bookingErrorText,
  formatDateTime,
  whatsappConfirmUrl,
} from "@/lib/booking-format";
import { recallBooking } from "@/lib/booking-session";
import type { BookingStatus } from "@/lib/booking-types";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard, Reveal } from "@/components/beko/primitives";
import { cn } from "@/lib/utils";

// The phone number is never put in the URL: only the reference travels as a search param, and the
// phone is prefilled from this tab's last booking when available.
export const Route = createFileRoute("/status")({
  validateSearch: (search: Record<string, unknown>): { ref?: string } => ({
    ref: typeof search.ref === "string" ? search.ref : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Track Booking — Beko Travel" },
      { name: "description", content: "Check the status of your Beko Travel booking." },
      { property: "og:url", content: "/status" },
    ],
    links: [{ rel: "canonical", href: "/status" }],
  }),
  component: StatusPage,
});

const STATUS_STYLE: Record<BookingStatus, { icon: typeof Clock; color: string; bg: string }> = {
  PENDING: { icon: Clock, color: "var(--amber)", bg: "bg-[var(--amber)]/10" },
  CONFIRMED: { icon: CheckCircle2, color: "var(--cyan)", bg: "bg-[var(--cyan)]/10" },
  COMPLETED: { icon: CheckCircle2, color: "var(--cyan)", bg: "bg-[var(--cyan)]/10" },
  EXPIRED: { icon: TimerOff, color: "var(--muted-foreground)", bg: "bg-muted" },
  CANCELLED: { icon: Ban, color: "var(--muted-foreground)", bg: "bg-muted" },
  NO_SHOW: { icon: XCircle, color: "oklch(0.6 0.22 25)", bg: "bg-destructive/10" },
};

function StatusPage() {
  const { t, lang } = useI18n();
  const search = Route.useSearch();
  const [ref, setRef] = useState(search.ref ?? "");
  const [phone, setPhone] = useState("");
  const autoRan = useRef(false);

  const mutation = useMutation({
    mutationFn: (input: { ref: string; phone: string }) =>
      bookingApi.lookupBooking(input.ref, input.phone),
  });
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string>();

  // The PDF is fetched with the same reference + phone that found the booking.
  async function downloadTicket() {
    const input = mutation.variables;
    if (!input) return;
    setDownloading(true);
    setDownloadError(undefined);
    try {
      const pdf = await bookingApi.downloadTicket(input.ref, input.phone);
      const url = URL.createObjectURL(pdf);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bileta-${input.ref.trim().toUpperCase()}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      setDownloadError(bookingErrorText(e, t));
    } finally {
      setDownloading(false);
    }
  }

  // Coming from the confirmation page: prefill the phone of the booking just made and look it up.
  useEffect(() => {
    const last = recallBooking();
    if (!last) return;
    if (!search.ref || last.reservationNumber === search.ref) {
      setRef(last.reservationNumber);
      setPhone(last.phone);
      if (search.ref && !autoRan.current) {
        autoRan.current = true;
        mutation.mutate({ ref: last.reservationNumber, phone: last.phone });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const booking = mutation.data;
  const style = booking ? STATUS_STYLE[booking.status] : undefined;
  const Icon = style?.icon;

  return (
    <>
      <PageHeader title={t("status.title")} sub={t("status.sub")} />
      <section className="mx-auto max-w-md px-4 pb-20">
        <Reveal>
          <GlassCard hover={false}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                mutation.mutate({ ref: ref.trim(), phone: phone.trim() });
              }}
              className="grid gap-4"
            >
              <label className="block">
                <span className="text-xs uppercase tracking-wider text-muted-foreground">
                  {t("status.refLabel")}
                </span>
                <input
                  required
                  value={ref}
                  onChange={(e) => setRef(e.target.value)}
                  placeholder="RES-20260101-000001"
                  className="mt-1.5 w-full rounded-xl border border-border bg-background/40 px-4 py-3 font-mono uppercase outline-none focus:border-[var(--cyan)]"
                />
              </label>
              <label className="block">
                <span className="text-xs uppercase tracking-wider text-muted-foreground">
                  {t("book.phone")}
                </span>
                <input
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+355 69 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background/40 px-4 py-3 outline-none focus:border-[var(--cyan)]"
                />
              </label>
              <button
                type="submit"
                disabled={mutation.isPending}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--cyan)] px-5 py-3 font-semibold text-[oklch(0.14_0.03_260)] transition disabled:opacity-60"
              >
                <Search className="h-4 w-4" />
                {mutation.isPending ? t("status.checking") : t("status.submit")}
              </button>
            </form>
          </GlassCard>
        </Reveal>

        {mutation.isError && (
          <Reveal delay={0.05}>
            <div
              role="alert"
              className="mt-5 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive"
            >
              {(mutation.error as { status?: number })?.status === 404
                ? t("status.notFound")
                : t("bookingErrors.generic")}
            </div>
          </Reveal>
        )}

        {booking && style && Icon && (
          <Reveal delay={0.05}>
            <GlassCard hover={false} className={cn("mt-5 text-center", style.bg)}>
              <div
                className="mx-auto grid h-14 w-14 place-items-center rounded-full"
                style={{ background: `color-mix(in oklch, ${style.color} 20%, transparent)` }}
              >
                <Icon className="h-7 w-7" style={{ color: style.color }} />
              </div>
              <h2 className="mt-4 text-xl font-bold" style={{ color: style.color }}>
                {t(`status.${booking.status.toLowerCase()}Title`)}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t(`status.${booking.status.toLowerCase()}Desc`)}
              </p>
              {booking.status === "PENDING" && booking.expiresAt && (
                <p className="mt-2 text-sm">
                  {t("wizard.confirm.holdUntil")}{" "}
                  <span className="font-semibold">{formatDateTime(booking.expiresAt, lang)}</span>
                </p>
              )}

              <div className="mt-4 rounded-xl border border-border px-4 py-3 text-left text-sm">
                <div className="font-mono text-xs tracking-wider text-muted-foreground">
                  {booking.reservationNumber}
                </div>
                <div className="mt-1 font-semibold">
                  {booking.boardingStop?.city ?? booking.journey.origin} →{" "}
                  {booking.dropOffStop?.city ?? booking.journey.destination}
                </div>
                <div className="text-muted-foreground">
                  {formatDateTime(boardingTimeOf(booking), lang)}
                </div>
                <ul className="mt-2 grid gap-0.5">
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
                {booking.ticketNumber && (
                  <div className="mt-2 border-t border-border pt-2">
                    {t("status.ticket")}:{" "}
                    <span className="font-mono font-semibold">{booking.ticketNumber}</span>
                  </div>
                )}
              </div>

              {booking.paid && (
                <button
                  type="button"
                  onClick={downloadTicket}
                  disabled={downloading}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--cyan)] px-5 py-3 font-bold text-[oklch(0.14_0.03_260)] transition disabled:opacity-60"
                >
                  <Download className="h-5 w-5" />
                  {t("status.downloadTicket")}
                </button>
              )}
              {downloadError && <p className="mt-2 text-sm text-destructive">{downloadError}</p>}
              {booking.status === "CONFIRMED" && !booking.paid && (
                <p className="mt-4 text-sm text-muted-foreground">
                  {t("status.ticketAfterPayment")}
                </p>
              )}
              {booking.status === "PENDING" && (
                <a
                  href={whatsappConfirmUrl(booking, t, lang)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-bold text-[#0b1f12] transition hover:brightness-110"
                >
                  <MessageCircle className="h-5 w-5" />
                  {t("wizard.confirm.whatsappCta")}
                </a>
              )}
              {(booking.status === "EXPIRED" || booking.status === "CANCELLED") && (
                <Link
                  to="/book"
                  className="mt-4 inline-flex items-center justify-center rounded-xl bg-[var(--cyan)] px-5 py-2.5 font-semibold text-[oklch(0.14_0.03_260)]"
                >
                  {t("status.bookAgain")}
                </Link>
              )}
            </GlassCard>
          </Reveal>
        )}
      </section>
    </>
  );
}
