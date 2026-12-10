import { useEffect, useState } from "react";
import { ArrowLeft, TicketIcon, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router-dom";
import { RouteLabel } from "@admin/components/common/RouteLabel";
import { Badge } from "@admin/components/ui/Badge";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { QueryState } from "@admin/components/feedback/QueryState";
import { toast } from "@admin/components/feedback/toastStore";
import { Button } from "@admin/components/ui/Button";
import { Card } from "@admin/components/ui/Card";
import { ConfirmDialog } from "@admin/components/ui/ConfirmDialog";
import { Skeleton } from "@admin/components/ui/Skeleton";
import { Table, type Column } from "@admin/components/ui/Table";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";
import { HoldPanel } from "@admin/features/reservations/HoldPanel";
import { PaymentPanel } from "@admin/features/reservations/PaymentPanel";
import { TicketView } from "@admin/features/reservations/TicketView";
import { canOfferCancellation, tripEnds } from "@admin/features/reservations/mappers";
import {
  useCancelReservation,
  useReservation,
  useTicket,
} from "@admin/features/reservations/queries";
import { useLocale } from "@admin/hooks/useLocale";
import type { Passenger, Reservation } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { fullName } from "@admin/utils/format";

function ReservationDetails({ reservation }: { reservation: Reservation }) {
  const { t } = useTranslation(["reservations", "common"]);
  const fmt = useLocale();
  const { user } = useAuth();
  const location = useLocation();
  const [showTicket, setShowTicket] = useState(location.hash === "#ticket");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const ticket = useTicket(reservation.id, showTicket);
  const cancel = useCancelReservation();

  useEffect(() => {
    if (showTicket && ticket.data)
      document.getElementById("ticket")?.scrollIntoView({ behavior: "smooth" });
  }, [showTicket, ticket.data]);

  // Counter details (passport, own stops, fare, extra luggage) only when the booking has them.
  const counterDetails = reservation.passengers.some(
    (p) => p.passportNumber || p.boardingStop || p.extraLuggageKg > 0,
  );
  const counterKeys = new Set(["passport", "trip", "fare", "luggage"]);
  const allColumns: Column<Passenger>[] = [
    { key: "name", header: t("passenger"), render: (p) => fullName(p) },
    { key: "seat", header: t("seat"), render: (p) => <strong>{p.seatNumber}</strong> },
    {
      key: "passport",
      header: t("passportNumber"),
      render: (p) => <span className="mono">{p.passportNumber ?? "—"}</span>,
    },
    { key: "phone", header: t("phone"), render: (p) => p.phone ?? "—" },
    {
      key: "trip",
      header: t("counter.trip"),
      render: (p) =>
        p.boardingStop && p.dropOffStop ? `${p.boardingStop.city} → ${p.dropOffStop.city}` : "—",
      hideOnMobile: true,
    },
    {
      key: "fare",
      header: t("counter.fare"),
      render: (p) => (p.fare == null ? "—" : fmt.currency(p.fare, reservation.currency)),
      hideOnMobile: true,
    },
    {
      key: "luggage",
      header: t("counter.extraLuggage"),
      render: (p) =>
        p.extraLuggageKg > 0
          ? `${p.extraLuggageKg} kg · ${fmt.currency(p.luggageFee, reservation.currency)}`
          : "—",
      hideOnMobile: true,
    },
    { key: "email", header: t("email"), render: (p) => p.email ?? "—", hideOnMobile: true },
  ];
  const passengerColumns = counterDetails
    ? allColumns
    : allColumns.filter((c) => !counterKeys.has(c.key));

  const isHold = reservation.status === "PENDING";
  const trip = tripEnds(reservation);

  const onCancel = () =>
    cancel.mutate(reservation.id, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.success(isHold ? t("hold.releasedToast") : t("cancelledToast"));
      },
      onError: (error) => {
        setConfirmOpen(false);
        toast.error(errorMessage(error, t));
      },
    });

  return (
    <div className="stack">
      <Card
        title={<span className="mono">{reservation.reservationNumber}</span>}
        actions={
          <>
            <Badge tone="neutral">{t(`source.${reservation.source}`)}</Badge>
            <StatusBadge status={reservation.status} />
          </>
        }
      >
        <dl className="detail-grid">
          <div>
            <dt>{t("journey")}</dt>
            <dd>
              <RouteLabel origin={trip.origin} destination={trip.destination} />
            </dd>
          </div>
          <div>
            <dt>{t("route")}</dt>
            <dd>
              {reservation.journey.routeCode} · {reservation.journey.routeName}
            </dd>
          </div>
          <div>
            <dt>{t("departure")}</dt>
            <dd>{fmt.dateTime(reservation.journey.departureTime)}</dd>
          </div>
          <div>
            <dt>{t("arrival")}</dt>
            <dd>{fmt.dateTime(reservation.journey.arrivalTime)}</dd>
          </div>
          <div>
            <dt>{t("total")}</dt>
            <dd className="price">{fmt.currency(reservation.totalAmount, reservation.currency)}</dd>
          </div>
          <div>
            <dt>{t("created")}</dt>
            <dd>{fmt.dateTime(reservation.createdAt)}</dd>
          </div>
          {reservation.confirmedAt && (
            <div>
              <dt>{t("confirmedAt")}</dt>
              <dd>{fmt.dateTime(reservation.confirmedAt)}</dd>
            </div>
          )}
          {reservation.cancelledAt && (
            <div>
              <dt>{t("cancelledAt")}</dt>
              <dd>{fmt.dateTime(reservation.cancelledAt)}</dd>
            </div>
          )}
        </dl>
        <Table
          columns={passengerColumns}
          rows={reservation.passengers}
          rowKey={(p) => p.id}
          caption={t("passengers")}
        />
        <div className="row no-print">
          {reservation.ticketNumber && (
            <Button
              icon={<TicketIcon size={16} />}
              onClick={() => setShowTicket(true)}
              disabled={showTicket}
            >
              {t("viewTicket")}
            </Button>
          )}
          {!isHold && canOfferCancellation(reservation, user) && (
            <Button
              variant="danger"
              icon={<XCircle size={16} />}
              onClick={() => setConfirmOpen(true)}
            >
              {t("cancelReservation")}
            </Button>
          )}
        </div>
      </Card>

      {reservation.source === "WEB" && (
        <HoldPanel reservation={reservation} onRelease={() => setConfirmOpen(true)} />
      )}

      {(reservation.status === "CONFIRMED" ||
        reservation.status === "COMPLETED" ||
        (reservation.status === "CANCELLED" && reservation.ticketNumber)) && (
        <PaymentPanel reservation={reservation} />
      )}

      {showTicket && (
        <QueryState query={ticket} loading={<Skeleton height={420} radius={16} />}>
          {(data) => <TicketView ticket={data} />}
        </QueryState>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={isHold ? t("hold.releaseTitle") : t("cancelConfirmTitle")}
        message={isHold ? t("hold.releaseMessage") : t("cancelConfirmMessage")}
        confirmLabel={isHold ? t("hold.release") : t("cancelReservation")}
        cancelLabel={t("keepReservation")}
        loading={cancel.isPending}
        onConfirm={onCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export default function ReservationDetailsPage() {
  const { id } = useParams();
  const { t } = useTranslation("reservations");
  const query = useReservation(id);
  return (
    <div className="stack">
      <Link to={PATHS.reservations} className="back-link no-print">
        <ArrowLeft size={16} aria-hidden="true" /> {t("backToReservations")}
      </Link>
      <QueryState query={query} loading={<Skeleton height={320} radius={12} />}>
        {(reservation) => <ReservationDetails reservation={reservation} />}
      </QueryState>
    </div>
  );
}
