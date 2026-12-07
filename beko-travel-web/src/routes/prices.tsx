import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { BOOKABLE_DESTINATIONS } from "@/lib/booking-data";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard, Reveal } from "@/components/beko/primitives";

const COUNTRY_FLAG: Record<"IT" | "FR", string> = { IT: "🇮🇹", FR: "🇫🇷" };

export const Route = createFileRoute("/prices")({
  head: () => ({
    meta: [
      { title: "Prices — Beko Travel" },
      {
        name: "description",
        content:
          "Beko Travel fares: Albania ↔ Italy €60 up to Brescia, €70 beyond; Albania ↔ France €120.",
      },
      { property: "og:url", content: "/prices" },
    ],
    links: [{ rel: "canonical", href: "/prices" }],
  }),
  component: PricesPage,
});

function PricesPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("prices.title")} sub={t("prices.sub")} />
      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 lg:px-8">
        <Reveal>
          <GlassCard hover={false} className="mb-6">
            <p className="text-sm text-muted-foreground">{t("prices.howItWorks")}</p>
          </GlassCard>
        </Reveal>

        <Reveal delay={0.05}>
          <GlassCard hover={false} className="overflow-hidden p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3">{t("prices.destination")}</th>
                  <th className="px-5 py-3 text-right">
                    {t("prices.fare")}
                    <span className="block font-normal normal-case tracking-normal">
                      {t("prices.oneWay")}
                    </span>
                  </th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {BOOKABLE_DESTINATIONS.map((d) => (
                  <tr
                    key={d.code}
                    className="border-b border-border/50 transition hover:bg-accent/30"
                  >
                    <td className="px-5 py-4 font-semibold">
                      <span className="mr-2" aria-hidden="true">
                        {d.code === "GNV" ? "🇨🇭" : COUNTRY_FLAG[d.country]}
                      </span>
                      {d.name}
                    </td>
                    <td className="px-5 py-4 text-right text-base font-bold text-[var(--amber)]">
                      €{d.fare}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to="/book"
                        search={{ dest: d.code }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--amber)] px-3 py-1.5 text-sm font-semibold text-[oklch(0.18_0.03_30)]"
                      >
                        {t("cta.bookNow")} <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </Reveal>

        <Reveal delay={0.1}>
          <GlassCard hover={false} className="mt-6">
            <h3 className="mb-2 font-semibold">{t("prices.discounts")}</h3>
            <p className="text-sm text-muted-foreground">{t("prices.notes")}</p>
          </GlassCard>
        </Reveal>
      </section>
    </>
  );
}
