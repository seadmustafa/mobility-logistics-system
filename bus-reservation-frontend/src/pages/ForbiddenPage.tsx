import { ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/EmptyState';
import { PATHS } from '@/constants/routes';

export default function ForbiddenPage() {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={<ShieldAlert size={28} />}
      title={t('states.forbiddenTitle')}
      description={t('states.forbiddenDescription')}
      action={
        <Link className="btn btn-primary btn-md" to={PATHS.dashboard}>
          {t('actions.backToDashboard')}
        </Link>
      }
    />
  );
}
