import { createFileRoute } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { BOOKABLE_DESTINATIONS } from "@/lib/booking-data";
import { GlassCard, Reveal } from "@/components/beko/primitives";
import { PageHeader } from "@/components/beko/page-header";
import { DestinationPicker } from "@/components/beko/booking/DestinationPicker";

export const Route = createFileRoute("/routes")({
  head: () => ({
    meta: [
      { title: "Routes — Beko Travel" },
      {
        name: "description",
        content: "All destinations Beko Travel serves from Albania to Italy and France.",
      },
      { property: "og:url", content: "/routes" },
    ],
    links: [{ rel: "canonical", href: "/routes" }],
  }),
  component: RoutesPage,
});

function RoutesPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("routes.title")} sub={t("routes.sub")} />
      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 lg:px-8">
        <Reveal>
          <GlassCard hover={false} className="p-4 sm:p-6">
            <DestinationPicker destinations={BOOKABLE_DESTINATIONS} mode="link" />
          </GlassCard>
        </Reveal>
      </section>
    </>
  );
}
