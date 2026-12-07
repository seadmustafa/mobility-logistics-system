import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalElements: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, totalPages, totalElements, onChange }: PaginationProps) {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label={t('pagination.label')}>
      <Button
        variant="secondary"
        size="sm"
        icon={<ChevronLeft size={16} />}
        disabled={page <= 0}
        onClick={() => onChange(page - 1)}
      >
        {t('pagination.previous')}
      </Button>
      <span className="muted" aria-live="polite">
        {t('pagination.status', { page: page + 1, totalPages, total: totalElements })}
      </span>
      <Button
        variant="secondary"
        size="sm"
        disabled={page >= totalPages - 1}
        onClick={() => onChange(page + 1)}
      >
        {t('pagination.next')}
        <ChevronRight size={16} aria-hidden="true" />
      </Button>
    </nav>
  );
}
