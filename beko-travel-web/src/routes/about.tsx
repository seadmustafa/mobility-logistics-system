import { createFileRoute } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";

import { PageHeader } from "@/components/beko/page-header";
import { GlassCard, Reveal, AnimatedCounter } from "@/components/beko/primitives";
import { MapPin } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Beko Travel" },
      {
        name: "description",
        content:
          "10+ years connecting Albania, Italy and France. Learn about Beko Travel's mission and fleet.",
      },
      { property: "og:url", content: "/about" },
    ],
    links: [{ rel: "canonical", href: "/about" }],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("about.title")} sub={t("about.sub")} />
      <section className="mx-auto max-w-5xl px-4 pb-20 grid gap-6">
        {["story", "mission", "fleet"].map((k, i) => (
          <Reveal key={k} delay={i * 0.08}>
            <GlassCard hover={false}>
              <h3 className="font-display text-2xl font-bold mb-3 text-gradient">
                {t(`about.${k}.t`)}
              </h3>
              <p className="text-muted-foreground leading-relaxed">{t(`about.${k}.d`)}</p>
            </GlassCard>
          </Reveal>
        ))}

        <Reveal>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 my-4">
            {[
              { n: 1, s: "+", k: "stats.years" },
              { n: 1000, s: "+", k: "stats.passengers" },
              { n: 8, s: "", k: "stats.routes" },
              { n: 2, s: "", k: "stats.fleet" },
            ].map((s) => (
              <div key={s.k} className="text-center glass rounded-2xl p-5">
                <div className="text-3xl font-display font-bold text-gradient">
                  <AnimatedCounter to={s.n} suffix={s.s} />
                </div>
                <div className="text-xs text-muted-foreground mt-1">{t(s.k)}</div>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal>
          <GlassCard hover={false}>
            <h3 className="font-display text-2xl font-bold mb-3 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[var(--cyan)]" /> {t("about.office")}
            </h3>
            <p className="text-muted-foreground mb-4">{t("contact.address")}</p>
            <div className="rounded-2xl overflow-hidden border border-border aspect-[16/9]">
              <iframe
                title="Beko Travel — Google Maps"
                src="https://maps.google.com/maps?q=42.0713887,19.5069864&z=18&output=embed"
                className="w-full h-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </GlassCard>
        </Reveal>
      </section>
    </>
  );
}
