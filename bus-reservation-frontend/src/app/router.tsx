import { lazy } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { PATHS, ROUTE_ROLES } from '@/constants/routes';
import { ProtectedRoute, PublicRoute, RoleRoute } from '@/features/auth/guards';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout } from '@/layouts/AuthLayout';

// Major pages are code-split.
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const JourneysPage = lazy(() => import('@/pages/JourneysPage'));
const JourneyDetailsPage = lazy(() => import('@/pages/JourneyDetailsPage'));
const ReservationsPage = lazy(() => import('@/pages/ReservationsPage'));
const ReservationDetailsPage = lazy(() => import('@/pages/ReservationDetailsPage'));
const CheckInPage = lazy(() => import('@/pages/CheckInPage'));
const ManagementPage = lazy(() => import('@/pages/ManagementPage'));
const ReportsPage = lazy(() => import('@/pages/ReportsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const ForbiddenPage = lazy(() => import('@/pages/ForbiddenPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

export const routes: RouteObject[] = [
  {
    element: <PublicRoute />,
    children: [{ element: <AuthLayout />, children: [{ path: PATHS.login, element: <LoginPage /> }] }],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <Navigate to={PATHS.dashboard} replace /> },
          { path: PATHS.dashboard, element: <DashboardPage /> },
          { path: PATHS.journeys, element: <JourneysPage /> },
          { path: '/journeys/:id', element: <JourneyDetailsPage /> },
          { path: PATHS.reservations, element: <ReservationsPage /> },
          { path: '/reservations/:id', element: <ReservationDetailsPage /> },
          {
            element: <RoleRoute roles={ROUTE_ROLES.checkIn} />,
            children: [{ path: PATHS.checkIn, element: <CheckInPage /> }],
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
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
