import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { BookableDestination } from "@/lib/booking-data";
import { cn } from "@/lib/utils";

const COUNTRY_FLAG: Record<"IT" | "FR", string> = { IT: "🇮🇹", FR: "🇫🇷" };
const COUNTRY_KEY: Record<"IT" | "FR", string> = { IT: "country.italy", FR: "country.france" };

export function DestinationPicker({
  destinations,
  mode,
  onSelect,
}: {
  destinations: BookableDestination[];
  mode: "link" | "select";
  onSelect?: (dest: BookableDestination) => void;
}) {
  const { t } = useI18n();
  const countries = Array.from(new Set(destinations.map((d) => d.country))) as ("IT" | "FR")[];
  const [country, setCountry] = useState<"IT" | "FR">(countries[0] ?? "IT");
  const visible = destinations.filter((d) => d.country === country);

  return (
    <div>
      <div className="mb-4 flex justify-center gap-2">
        {countries.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCountry(c)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition",
              country === c
                ? "bg-[var(--cyan)] text-[oklch(0.14_0.03_260)]"
                : "glass text-muted-foreground hover:text-foreground",
            )}
          >
            <span aria-hidden="true">{COUNTRY_FLAG[c]}</span>
            {t(COUNTRY_KEY[c])}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {visible.map((dest) => {
          const content = (
            <>
              <span className="flex flex-col">
                <span className="font-semibold">{dest.name}</span>
                <span className="text-xs text-muted-foreground">
                  {t("prices.oneWay")} · <span className="text-[var(--amber)]">€{dest.fare}</span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[var(--cyan)] opacity-0 transition group-hover:opacity-100" />
            </>
          );
          const className =
            "group flex items-center justify-between gap-2 rounded-xl border border-border px-4 py-3 text-left transition hover:border-[var(--cyan)]/60 hover:bg-accent";
          return mode === "link" ? (
            <Link key={dest.code} to="/book" search={{ dest: dest.code }} className={className}>
              {content}
            </Link>
          ) : (
            <button
              key={dest.code}
              type="button"
              onClick={() => onSelect?.(dest)}
              className={className}
            >
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
