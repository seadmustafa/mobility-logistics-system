import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { FullPageSpinner } from "@admin/components/feedback/FullPageSpinner";
import { LanguageSelect } from "@admin/components/layout/LanguageSelect";
import { ThemeSelect } from "@admin/components/layout/ThemeSelect";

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
