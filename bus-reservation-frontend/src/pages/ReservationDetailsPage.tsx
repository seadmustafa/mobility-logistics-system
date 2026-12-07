import { useEffect, useState } from 'react';
import { ArrowLeft, TicketIcon, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useParams } from 'react-router-dom';
import { RouteLabel } from '@/components/common/RouteLabel';
import { StatusBadge } from '@/components/common/StatusBadge';
import { QueryState } from '@/components/feedback/QueryState';
import { toast } from '@/components/feedback/toastStore';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, type Column } from '@/components/ui/Table';
import { PATHS } from '@/constants/routes';
import { useAuth } from '@/features/auth/useAuth';
import { TicketView } from '@/features/reservations/TicketView';
import { canOfferCancellation } from '@/features/reservations/mappers';
import { useCancelReservation, useReservation, useTicket } from '@/features/reservations/queries';
import { useLocale } from '@/hooks/useLocale';
import type { Passenger, Reservation } from '@/types/api';
import { errorMessage } from '@/utils/errors';
import { fullName } from '@/utils/format';

function ReservationDetails({ reservation }: { reservation: Reservation }) {
  const { t } = useTranslation(['reservations', 'common']);
  const fmt = useLocale();
  const { user } = useAuth();
  const location = useLocation();
  const [showTicket, setShowTicket] = useState(location.hash === '#ticket');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const ticket = useTicket(reservation.id, showTicket);
  const cancel = useCancelReservation();

  useEffect(() => {
    if (showTicket && ticket.data) document.getElementById('ticket')?.scrollIntoView({ behavior: 'smooth' });
  }, [showTicket, ticket.data]);

  const passengerColumns: Column<Passenger>[] = [
    { key: 'name', header: t('passenger'), render: (p) => fullName(p) },
    { key: 'seat', header: t('seat'), render: (p) => <strong>{p.seatNumber}</strong> },
    { key: 'email', header: t('email'), render: (p) => p.email ?? '—', hideOnMobile: true },
    { key: 'phone', header: t('phone'), render: (p) => p.phone ?? '—', hideOnMobile: true },
  ];

  const onCancel = () =>
    cancel.mutate(reservation.id, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.success(t('cancelledToast'));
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
        actions={<StatusBadge status={reservation.status} />}
      >
        <dl className="detail-grid">
          <div>
            <dt>{t('journey')}</dt>
            <dd>
              <RouteLabel origin={reservation.journey.origin} destination={reservation.journey.destination} />
            </dd>
          </div>
          <div>
            <dt>{t('route')}</dt>
            <dd>
              {reservation.journey.routeCode} · {reservation.journey.routeName}
            </dd>
          </div>
          <div>
            <dt>{t('departure')}</dt>
            <dd>{fmt.dateTime(reservation.journey.departureTime)}</dd>
          </div>
          <div>
            <dt>{t('arrival')}</dt>
            <dd>{fmt.dateTime(reservation.journey.arrivalTime)}</dd>
          </div>
          <div>
            <dt>{t('total')}</dt>
            <dd className="price">{fmt.currency(reservation.totalAmount, reservation.currency)}</dd>
          </div>
          <div>
            <dt>{t('created')}</dt>
            <dd>{fmt.dateTime(reservation.createdAt)}</dd>
          </div>
          {reservation.cancelledAt && (
            <div>
              <dt>{t('cancelledAt')}</dt>
              <dd>{fmt.dateTime(reservation.cancelledAt)}</dd>
            </div>
          )}
        </dl>
        <Table
          columns={passengerColumns}
          rows={reservation.passengers}
          rowKey={(p) => p.id}
          caption={t('passengers')}
        />
        <div className="row no-print">
          <Button icon={<TicketIcon size={16} />} onClick={() => setShowTicket(true)} disabled={showTicket}>
            {t('viewTicket')}
          </Button>
          {canOfferCancellation(reservation, user) && (
            <Button variant="danger" icon={<XCircle size={16} />} onClick={() => setConfirmOpen(true)}>
              {t('cancelReservation')}
            </Button>
          )}
        </div>
      </Card>

      {showTicket && (
        <QueryState query={ticket} loading={<Skeleton height={420} radius={16} />}>
          {(data) => <TicketView ticket={data} />}
        </QueryState>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={t('cancelConfirmTitle')}
        message={t('cancelConfirmMessage')}
        confirmLabel={t('cancelReservation')}
        cancelLabel={t('keepReservation')}
        loading={cancel.isPending}
        onConfirm={onCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export default function ReservationDetailsPage() {
  const { id } = useParams();
  const { t } = useTranslation('reservations');
  const query = useReservation(id);
  return (
    <div className="stack">
      <Link to={PATHS.reservations} className="back-link no-print">
        <ArrowLeft size={16} aria-hidden="true" /> {t('backToReservations')}
      </Link>
      <QueryState query={query} loading={<Skeleton height={320} radius={12} />}>
        {(reservation) => <ReservationDetails reservation={reservation} />}
      </QueryState>
    </div>
  );
}
