import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

export type BookingStep = 'seats' | 'passengers' | 'summary' | 'done';
const STEPS: BookingStep[] = ['seats', 'passengers', 'summary', 'done'];

export function StepIndicator({ current }: { current: BookingStep }) {
  const { t } = useTranslation('reservations');
  const index = STEPS.indexOf(current);
  return (
    <ol className="steps" aria-label={t('steps.label')}>
      {STEPS.map((step, i) => (
        <li
          key={step}
          className={clsx('step', i < index && 'step-done', i === index && 'step-current')}
          aria-current={i === index ? 'step' : undefined}
        >
          <span className="step-index" aria-hidden="true">
            {i + 1}
          </span>
          {t(`steps.${step}`)}
        </li>
      ))}
    </ol>
  );
}
