import { createFileRoute } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard } from "@/components/beko/primitives";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms — Beko Travel" },
      { name: "description", content: "Beko Travel terms and conditions." },
      { property: "og:url", content: "/terms" },
    ],
    links: [{ rel: "canonical", href: "/terms" }],
  }),
  component: Page,
});

function Page() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("legal.terms")} />
      <section className="mx-auto max-w-3xl px-4 pb-20">
        <GlassCard hover={false}>
          <div className="prose prose-sm max-w-none text-muted-foreground space-y-4">
            <h3 className="text-foreground font-semibold">Booking</h3>
            <p>
              A booking is confirmed once payment has been received. Passengers must present a valid
              passport at boarding.
            </p>
            <h3 className="text-foreground font-semibold">Responsibilities</h3>
            <p>
              Beko Travel is not liable for delays caused by border controls, weather, traffic or
              force majeure events.
            </p>
            <h3 className="text-foreground font-semibold">Luggage</h3>
            <p>
              Each passenger may bring 1 suitcase (up to 20 kg) and 1 cabin bag free of charge.
              Extra luggage is subject to fees and availability.
            </p>
            <h3 className="text-foreground font-semibold">Conduct</h3>
            <p>
              Passengers must comply with crew instructions. Smoking and alcohol are not permitted
              on board.
            </p>
          </div>
        </GlassCard>
      </section>
    </>
  );
}
