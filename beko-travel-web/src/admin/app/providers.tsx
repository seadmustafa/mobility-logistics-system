import { useState, type ReactNode } from "react";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import { Toaster } from "@admin/components/feedback/Toaster";
import { AuthProvider } from "@admin/features/auth/AuthProvider";
import { useLanguageSync } from "@admin/hooks/useLanguageSync";
import { useThemeSync } from "@admin/hooks/useThemeSync";
import i18n from "@admin/i18n/config";
import { createQueryClient } from "./queryClient";

function PreferenceSync() {
  useThemeSync();
  useLanguageSync();
  return null;
}

export function AppProviders({
  children,
  queryClient,
}: {
  children: ReactNode;
  queryClient?: QueryClient;
}) {
  const [client] = useState(() => queryClient ?? createQueryClient());
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={client}>
        <PreferenceSync />
        <AuthProvider>
          {children}
          <Toaster />
        </AuthProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
