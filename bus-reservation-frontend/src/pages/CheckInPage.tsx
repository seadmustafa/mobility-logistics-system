import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/feedback/ErrorState';
import { EmptyState } from '@/components/feedback/EmptyState';
import { toast } from '@/components/feedback/toastStore';
import { Card } from '@/components/ui/Card';
import { CheckInForm } from '@/features/checkin/CheckInForm';
import { CheckInResult } from '@/features/checkin/CheckInResult';
import { useCheckIn, useLookupCheckIn } from '@/features/checkin/useCheckIn';
import type { CheckIn, CheckInRequest } from '@/types/api';
import { errorMessage } from '@/utils/errors';

export default function CheckInPage() {
  const { t } = useTranslation('checkin');
  const lookup = useLookupCheckIn();
  const checkIn = useCheckIn();
  const [result, setResult] = useState<{ status: CheckIn; request: CheckInRequest } | null>(null);

  const onLookup = (value: string) => {
    setResult(null);
    lookup.mutate(value, { onSuccess: setResult });
  };

  const onCheckIn = () => {
    if (!result) return;
    checkIn.mutate(result.request, {
      onSuccess: (status) => {
        setResult({ ...result, status });
        toast.success(t('success'));
      },
      onError: (error) => toast.error(errorMessage(error, t)),
    });
  };

  const notFound = lookup.error && 'notFound' in (lookup.error as object);

  return (
    <div className="stack">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <Card>
        <CheckInForm onLookup={onLookup} loading={lookup.isPending} />
      </Card>
      {lookup.isError &&
        (notFound ? <EmptyState title={t('notFound')} /> : <ErrorState error={lookup.error} />)}
      {result && (
        <CheckInResult result={result.status} onCheckIn={onCheckIn} checkingIn={checkIn.isPending} />
      )}
    </div>
  );
}
