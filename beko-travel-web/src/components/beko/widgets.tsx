import { useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { BEKO } from "@/lib/beko";
import { useI18n } from "@/lib/i18n";

export function WhatsAppButton() {
  return (
    <a
      href={BEKO.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp"
      className="fixed bottom-6 right-6 z-40 glass rounded-full p-4 animate-pulse-glow hover:scale-105 transition"
    >
      <MessageCircle className="h-6 w-6 text-[var(--cyan)]" />
    </a>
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
    <div className="fixed bottom-6 left-6 right-24 sm:right-auto sm:max-w-md z-40 glass rounded-2xl p-4 shadow-xl">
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
