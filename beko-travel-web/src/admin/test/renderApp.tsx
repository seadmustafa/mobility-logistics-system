import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { QueryClient } from "@tanstack/react-query";
import { AppProviders } from "@admin/app/providers";
import { routes } from "@admin/app/router";
import { tokenStorage } from "@admin/services/auth/tokenStorage";
import type { Role } from "@admin/types/auth";

/**
 * Renders the real route tree (guards, layout, lazy pages) at `path`.
 * With `as`, a session for that role is restored through the normal refresh flow.
 */
export function renderApp(path: string, options: { as?: Role } = {}) {
  if (options.as) tokenStorage.setTokens("", `refresh-${options.as}`);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const user = userEvent.setup();
  const utils = render(
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...utils, user, router, queryClient };
}
