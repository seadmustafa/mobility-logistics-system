/** Public runtime configuration. Only VITE_* variables are exposed; never put secrets here. */
export const config = {
  // Same origin as the website: the dev server and the production proxy route /api to the backend.
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api/v1",
} as const;

/** Element that wraps the whole staff panel: theme attribute target and portal container. */
export const ADMIN_ROOT_ID = "admin-root";
