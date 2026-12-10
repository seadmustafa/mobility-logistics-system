import { useEffect, useState } from "react";
import { MapPin, X } from "lucide-react";
import { BEKO } from "@/lib/beko";
import { useI18n } from "@/lib/i18n";

/** The WhatsApp glyph (the brand mark, used to link to a WhatsApp chat). */
function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.16-3.48-8.41" />
    </svg>
  );
}

/**
 * Bottom-right contact buttons: the office on Google Maps, and WhatsApp with its label (the office
 * confirms every booking there).
 */
export function WhatsAppButton() {
  const { t } = useI18n();
  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
      <a
        href={BEKO.mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("fab.location")}
        title={t("fab.location")}
        className="glass inline-flex items-center gap-2 rounded-full py-3 pl-3.5 pr-5 font-semibold shadow-lg transition hover:scale-105"
      >
        <MapPin className="h-5 w-5 text-[#EA4335]" aria-hidden="true" />
        <span>{t("fab.locationLabel")}</span>
      </a>
      <a
        href={BEKO.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("fab.whatsapp")}
        className="inline-flex items-center gap-2 rounded-full bg-[#25D366] py-3 pl-3.5 pr-5 font-semibold text-[#0b1424] shadow-lg transition hover:scale-105 hover:brightness-105"
      >
        <WhatsAppGlyph className="h-6 w-6" />
        <span>WhatsApp</span>
      </a>
    </div>
  );
}

export function CookieBanner() {
  const [show, setShow] = useState(false);
  const { t } = useI18n();
  useEffect(() => {
    try {
      if (!localStorage.getItem("beko-cookie")) setShow(true);
    } catch {
      // storage unavailable (private mode)
    }
  }, []);
  const close = (v: "accept" | "decline") => {
    try {
      localStorage.setItem("beko-cookie", v);
    } catch {
      // storage unavailable (private mode)
    }
    setShow(false);
  };
  if (!show) return null;
  return (
    <div className="fixed bottom-36 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-md z-40 glass rounded-2xl p-4 shadow-xl">
      <div className="flex items-start gap-3">
        <p className="text-sm text-muted-foreground flex-1">{t("cookie.text")}</p>
        <button
          onClick={() => close("decline")}
          aria-label="Close"
          className="p-1 hover:bg-accent rounded"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex gap-2 mt-3">
        <button
          onClick={() => close("accept")}
          className="px-3 py-1.5 text-sm rounded-lg bg-[var(--cyan)] text-[oklch(0.14_0.03_260)] font-semibold"
        >
          {t("cookie.accept")}
        </button>
        <button
          onClick={() => close("decline")}
          className="px-3 py-1.5 text-sm rounded-lg border border-border hover:bg-accent"
        >
          {t("cookie.decline")}
        </button>
      </div>
    </div>
  );
}
