import { MapPinOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/EmptyState';
import { PATHS } from '@/constants/routes';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={<MapPinOff size={28} />}
      title={t('states.notFoundTitle')}
      description={t('states.notFoundDescription')}
      action={
        <Link className="btn btn-primary btn-md" to={PATHS.dashboard}>
          {t('actions.backToDashboard')}
        </Link>
      }
    />
  );
}
