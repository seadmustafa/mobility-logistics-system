import { Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router-dom';
import { SkeletonList } from '@/components/ui/Skeleton';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { PAGE_TITLES } from '@/constants/navigation';

export function AppLayout() {
  const { t } = useTranslation();
  const location = useLocation();

  useEffect(() => {
    const key = PAGE_TITLES['/' + (location.pathname.split('/')[1] ?? '')];
    document.title = key ? `${t(key)} · ${t('appName')}` : t('appName');
  }, [location.pathname, t]);

  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        {t('actions.skipToContent')}
      </a>
      <Sidebar />
      <div className="app-body">
        <Header />
        <main id="main" className="app-main" tabIndex={-1}>
          <Suspense fallback={<SkeletonList count={4} />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
