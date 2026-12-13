import { ADMIN_ROOT_ID } from "@admin/constants/config";

/**
 * Marks the staff panel's root while the theme or the language changes, so the stylesheet can cross-fade
 * colours (data-switching="theme") or softly fade the page in (data-switching="language"). Skipped when the
 * user prefers reduced motion.
 */
export function playSwitchTransition(kind: "theme" | "language", durationMs = 450) {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.getElementById(ADMIN_ROOT_ID);
  if (!root) return;
  root.setAttribute("data-switching", kind);
  window.setTimeout(() => {
    if (root.getAttribute("data-switching") === kind) root.removeAttribute("data-switching");
  }, durationMs);
}
