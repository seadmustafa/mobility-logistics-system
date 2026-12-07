import { createFileRoute } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard } from "@/components/beko/primitives";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Beko Travel" },
      { name: "description", content: "Beko Travel privacy policy." },
      { property: "og:url", content: "/privacy" },
    ],
    links: [{ rel: "canonical", href: "/privacy" }],
  }),
  component: Page,
});

function Page() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("legal.privacy")} />
      <section className="mx-auto max-w-3xl px-4 pb-20">
        <GlassCard hover={false}>
          <div className="prose prose-sm max-w-none text-muted-foreground space-y-4">
            <p>
              Beko Travel respects your privacy. We collect only the information needed to process
              your bookings: name, contact details, travel dates and passenger information.
            </p>
            <h3 className="text-foreground font-semibold">Data we collect</h3>
            <p>
              Personal identification, contact information, booking history and technical data
              (cookies, IP).
            </p>
            <h3 className="text-foreground font-semibold">How we use it</h3>
            <p>
              To confirm bookings, communicate with you about your trip, comply with border-crossing
              requirements, and improve our service.
            </p>
            <h3 className="text-foreground font-semibold">Your rights</h3>
            <p>
              You may request access, correction or deletion of your data at any time by emailing{" "}
              {`bekotravel26@gmail.com`}.
            </p>
          </div>
        </GlassCard>
      </section>
    </>
  );
}
