import { lazy } from "react";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom";
import { PATHS, ROUTE_ROLES } from "@admin/constants/routes";
import { ProtectedRoute, PublicRoute, RoleRoute } from "@admin/features/auth/guards";
import { AppLayout } from "@admin/layouts/AppLayout";
import { AuthLayout } from "@admin/layouts/AuthLayout";

// Major pages are code-split.
const LoginPage = lazy(() => import("@admin/pages/LoginPage"));
const DashboardPage = lazy(() => import("@admin/pages/DashboardPage"));
const JourneysPage = lazy(() => import("@admin/pages/JourneysPage"));
const JourneyDetailsPage = lazy(() => import("@admin/pages/JourneyDetailsPage"));
const ReservationsPage = lazy(() => import("@admin/pages/ReservationsPage"));
const ReservationDetailsPage = lazy(() => import("@admin/pages/ReservationDetailsPage"));
const ShipmentsPage = lazy(() => import("@admin/pages/ShipmentsPage"));
const CheckInPage = lazy(() => import("@admin/pages/CheckInPage"));
const ManagementPage = lazy(() => import("@admin/pages/ManagementPage"));
const ReportsPage = lazy(() => import("@admin/pages/ReportsPage"));
const SettingsPage = lazy(() => import("@admin/pages/SettingsPage"));
const ForbiddenPage = lazy(() => import("@admin/pages/ForbiddenPage"));
const NotFoundPage = lazy(() => import("@admin/pages/NotFoundPage"));

export const routes: RouteObject[] = [
  {
    element: <PublicRoute />,
    children: [
      { element: <AuthLayout />, children: [{ path: PATHS.login, element: <LoginPage /> }] },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/", element: <Navigate to={PATHS.dashboard} replace /> },
          { path: PATHS.dashboard, element: <DashboardPage /> },
          { path: PATHS.journeys, element: <JourneysPage /> },
          { path: "/journeys/:id", element: <JourneyDetailsPage /> },
          { path: PATHS.reservations, element: <ReservationsPage /> },
          { path: "/reservations/:id", element: <ReservationDetailsPage /> },
          {
            element: <RoleRoute roles={ROUTE_ROLES.checkIn} />,
            children: [{ path: PATHS.checkIn, element: <CheckInPage /> }],
          },
          {
            element: <RoleRoute roles={ROUTE_ROLES.shipments} />,
            children: [{ path: PATHS.shipments, element: <ShipmentsPage /> }],
          },
          {
            element: <RoleRoute roles={ROUTE_ROLES.management} />,
            children: [{ path: PATHS.management, element: <ManagementPage /> }],
          },
          {
            element: <RoleRoute roles={ROUTE_ROLES.reports} />,
            children: [{ path: PATHS.reports, element: <ReportsPage /> }],
          },
          { path: PATHS.settings, element: <SettingsPage /> },
          { path: PATHS.forbidden, element: <ForbiddenPage /> },
          { path: PATHS.notFound, element: <NotFoundPage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

/** The staff panel lives under /admin of the website. */
export const ADMIN_BASENAME = "/admin";

export function createAppRouter() {
  return createBrowserRouter(routes, { basename: ADMIN_BASENAME });
}
