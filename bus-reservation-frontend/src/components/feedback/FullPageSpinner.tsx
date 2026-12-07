import { useTranslation } from 'react-i18next';
import { Spinner } from '@/components/ui/Spinner';

export function FullPageSpinner() {
  const { t } = useTranslation();
  return (
    <div className="full-page-center">
      <Spinner size={32} label={t('states.loading')} />
    </div>
  );
}
