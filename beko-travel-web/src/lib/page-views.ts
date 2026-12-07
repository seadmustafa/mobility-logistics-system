import { useEffect, useRef } from "react";

// Anonymous page-view counter (no cookies). The backend stores the IP anonymized and counts visitors per day.
// Only the path is sent: query strings can hold personal data (e.g. a booking reference).

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") || "/api/v1";

export function sendPageView(path: string, referrer?: string): void {
  try {
    void fetch(`${API_BASE}/public/visits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: path.slice(0, 200), referrer: referrer || null }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // statistics must never break the page
  }
}

/** Counts every website page the visitor opens; the staff panel (/admin) is not counted. */
export function usePageViews(pathname: string): void {
  const first = useRef(true);
  useEffect(() => {
    if (typeof window === "undefined" || pathname === "/admin" || pathname.startsWith("/admin/"))
      return;
    // The referrer only matters for the page the visit started on.
    sendPageView(pathname, first.current ? document.referrer : undefined);
    first.current = false;
  }, [pathname]);
}
