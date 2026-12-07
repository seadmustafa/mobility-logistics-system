import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { FullPageSpinner } from "@admin/components/feedback/FullPageSpinner";
import { PATHS } from "@admin/constants/routes";
import type { Permission, Role } from "@admin/types/auth";
import { useAuth } from "./useAuth";

/** Requires a session; otherwise redirects to /login and remembers where the user was going. */
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === "loading") return <FullPageSpinner />;
  if (status === "anonymous")
    return <Navigate to={PATHS.login} replace state={{ from: location }} />;
  return <Outlet />;
}

/** Only for anonymous visitors (e.g. /login). */
export function PublicRoute() {
  const { status } = useAuth();
  if (status === "loading") return <FullPageSpinner />;
  if (status === "authenticated") return <Navigate to={PATHS.dashboard} replace />;
  return <Outlet />;
}

/** UX guard by role. The backend still authorizes every request. */
export function RoleRoute({ roles }: { roles: readonly Role[] }) {
  const { hasRole } = useAuth();
  if (!hasRole(...roles)) return <Navigate to={PATHS.forbidden} replace />;
  return <Outlet />;
}

/** Renders children only for users with one of the roles. */
export function RoleGuard({
  roles,
  children,
  fallback = null,
}: {
  roles: readonly Role[];
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { hasRole } = useAuth();
  return <>{hasRole(...roles) ? children : fallback}</>;
}

/** Renders children only for users with one of the permissions. */
export function PermissionGuard({
  permissions,
  children,
  fallback = null,
}: {
  permissions: readonly Permission[];
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { hasPermission } = useAuth();
  return <>{hasPermission(...permissions) ? children : fallback}</>;
}
