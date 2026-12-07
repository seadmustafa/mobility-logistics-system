import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { FullPageSpinner } from '@/components/feedback/FullPageSpinner';
import { LanguageSelect } from '@/components/layout/LanguageSelect';
import { ThemeSelect } from '@/components/layout/ThemeSelect';

export function AuthLayout() {
  return (
    <div className="auth-shell">
      <div className="auth-toolbar">
        <LanguageSelect />
        <ThemeSelect />
      </div>
      <main className="auth-main">
        <Suspense fallback={<FullPageSpinner />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
