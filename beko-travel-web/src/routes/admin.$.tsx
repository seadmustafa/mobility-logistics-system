import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

// The staff panel: /admin and everything below it. Rendered only in the browser (it is behind a login and
// needs no SEO), and loaded as a separate bundle so website visitors never download it.
const AdminApp = lazy(() => import("@/admin/AdminApp"));

export const Route = createFileRoute("/admin/$")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Staff — Beko Travel" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminRoute,
});

function AdminRoute() {
  return (
    <Suspense fallback={null}>
      <AdminApp />
    </Suspense>
  );
}
