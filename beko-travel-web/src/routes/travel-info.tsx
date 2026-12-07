import { createFileRoute } from "@tanstack/react-router";
import { FileText, Luggage, Globe, BusFront } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard, Reveal } from "@/components/beko/primitives";

export const Route = createFileRoute("/travel-info")({
  head: () => ({
    meta: [
      { title: "Travel Info — Beko Travel" },
      {
        name: "description",
        content: "Documents, luggage, border crossing tips for traveling Albania ↔ Italy.",
      },
      { property: "og:url", content: "/travel-info" },
    ],
    links: [{ rel: "canonical", href: "/travel-info" }],
  }),
  component: TravelPage,
});

function TravelPage() {
  const { t } = useI18n();
  const items = [
    { icon: FileText, k: "docs" },
    { icon: Luggage, k: "luggage" },
    { icon: Globe, k: "border" },
    { icon: BusFront, k: "boarding" },
  ];
  return (
    <>
      <PageHeader title={t("travel.title")} sub={t("travel.sub")} />
      <section className="mx-auto max-w-5xl px-4 pb-20 grid gap-5 sm:grid-cols-2">
        {items.map(({ icon: Icon, k }, i) => (
          <Reveal key={k} delay={i * 0.08}>
            <GlassCard className="h-full">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[var(--cyan)] to-[var(--violet)] grid place-items-center mb-4">
                <Icon className="h-5 w-5 text-white" />
              </div>
              <h3 className="font-semibold text-lg mb-2">{t(`travel.${k}.t`)}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{t(`travel.${k}.d`)}</p>
            </GlassCard>
          </Reveal>
        ))}
      </section>
    </>
  );
}
