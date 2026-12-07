import { Bus, CalendarClock, Store, Ticket, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { QueryState } from '@/components/feedback/QueryState';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useAuth } from '@/features/auth/useAuth';
import { useManagedJourneys } from '@/features/journeys/queries';
import { useBuses, useStores, useUsers } from '@/features/management/queries';
import { useReservationReport, useSeatUtilizationReport } from '@/features/reports/queries';
import { useLocale } from '@/hooks/useLocale';
import { todayIso } from '@/utils/format';
import { StatCard } from './StatCard';

export function AdminDashboard() {
  const { t } = useTranslation('dashboard');
  const fmt = useLocale();
  const { user } = useAuth();
  const today = todayIso();
  const users = useUsers({ size: 1 });
  const reservations = useReservationReport({ from: today, to: today });
  const upcoming = useManagedJourneys({ from: today, status: 'SCHEDULED', size: 1 });
  const buses = useBuses({ size: 1 });
  const stores = useStores({ status: 'ACTIVE', size: 1 });
  const utilization = useSeatUtilizationReport({ from: today });

  return (
    <div className="stack">
      <h1>{t('welcome', { name: user?.firstName })}</h1>
      <div className="grid">
        <StatCard
          label={t('totalUsers')}
          value={users.data?.totalElements ?? 0}
          icon={<Users size={20} />}
          loading={users.isPending}
        />
        <StatCard
          label={t('todaysReservations')}
          value={reservations.data?.totalReservations ?? 0}
          icon={<Ticket size={20} />}
          loading={reservations.isPending}
        />
        <StatCard
          label={t('upcomingJourneys')}
          value={upcoming.data?.totalElements ?? 0}
          icon={<CalendarClock size={20} />}
          loading={upcoming.isPending}
        />
        <StatCard
          label={t('totalBuses')}
          value={buses.data?.totalElements ?? 0}
          icon={<Bus size={20} />}
          loading={buses.isPending}
        />
        <StatCard
          label={t('activeStores')}
          value={stores.data?.totalElements ?? 0}
          icon={<Store size={20} />}
          loading={stores.isPending}
        />
      </div>
      <Card title={t('upcomingUtilization')}>
        <QueryState
          query={utilization}
          isEmpty={(d) => d.length === 0}
          empty={<EmptyState title={t('noData')} />}
        >
          {(rows) => (
            <ul className="bar-list">
              {rows.map((r) => (
                <li key={r.routeId}>
                  <div className="row-between small">
                    <span>
                      <strong>{r.routeCode}</strong> {r.routeName}
                    </span>
                    <span>{fmt.percent(r.utilizationPercent)}</span>
                  </div>
                  <div
                    className="bar"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={r.utilizationPercent}
                    aria-label={r.routeCode}
                  >
                    <span style={{ width: `${Math.min(100, r.utilizationPercent)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </Card>
    </div>
  );
}
