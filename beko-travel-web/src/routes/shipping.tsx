import { createFileRoute } from "@tanstack/react-router";
import { Luggage, Package } from "lucide-react";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard, Reveal } from "@/components/beko/primitives";
import { fill, money, ShippingCalculator } from "@/components/beko/shipping-calculator";
import { CARGO_RATE_PER_KG } from "@/lib/cargo";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/shipping")({
  head: () => ({
    meta: [
      { title: "Parcels & Suitcases — Beko Travel" },
      {
        name: "description",
        content:
          "Send suitcases, parcels and cargo between Albania, Italy and France: €1.50/kg Italy, €2/kg France. Instant price calculator.",
      },
      { property: "og:url", content: "/shipping" },
    ],
    links: [{ rel: "canonical", href: "/shipping" }],
  }),
  component: ShippingPage,
});

function ShippingPage() {
  const { t, lang } = useI18n();
  const rates = { it: money(CARGO_RATE_PER_KG.IT, lang), fr: money(CARGO_RATE_PER_KG.FR, lang) };
  return (
    <>
      <PageHeader title={t("shipping.title")} sub={t("shipping.sub")} />
      <section className="mx-auto max-w-5xl px-4 pb-20 grid gap-6">
        <Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["IT", "FR"] as const).map((line) => (
              <GlassCard key={line} hover={false} className="flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--cyan)]/15">
                  <Package className="h-6 w-6 text-[var(--cyan)]" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm text-muted-foreground">
                    {t(line === "IT" ? "shipping.rateIT" : "shipping.rateFR")}
                  </p>
                  <p className="text-2xl font-bold">
                    {money(CARGO_RATE_PER_KG[line], lang)}{" "}
                    <span className="text-base font-medium text-muted-foreground">
                      {t("shipping.perKg")}
                    </span>
                  </p>
                </div>
              </GlassCard>
            ))}
          </div>
        </Reveal>
        <Reveal delay={0.05}>
          <GlassCard hover={false} className="flex items-start gap-4">
            <Luggage className="mt-1 h-6 w-6 shrink-0 text-[var(--amber)]" aria-hidden="true" />
            <div>
              <h2 className="font-semibold">{t("shipping.extraTitle")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {fill(t("shipping.extraText"), rates)}
              </p>
            </div>
          </GlassCard>
        </Reveal>
        <Reveal delay={0.1}>
          <ShippingCalculator />
        </Reveal>
      </section>
    </>
  );
}
