import { createFileRoute } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard } from "@/components/beko/primitives";

export const Route = createFileRoute("/cancellation")({
  head: () => ({
    meta: [
      { title: "Cancellation Policy — Beko Travel" },
      { name: "description", content: "Beko Travel cancellation policy." },
      { property: "og:url", content: "/cancellation" },
    ],
    links: [{ rel: "canonical", href: "/cancellation" }],
  }),
  component: Page,
});

function Page() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("legal.cancellation")} />
      <section className="mx-auto max-w-3xl px-4 pb-20">
        <GlassCard hover={false}>
          <div className="prose prose-sm max-w-none text-muted-foreground space-y-4">
            <h3 className="text-foreground font-semibold">{t("cancel.refund.t")}</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>{t("cancel.refund.1")}</li>
              <li>{t("cancel.refund.2")}</li>
              <li>{t("cancel.refund.3")}</li>
            </ul>
            <h3 className="text-foreground font-semibold">{t("cancel.changes.t")}</h3>
            <p>{t("cancel.changes.d")}</p>
            <h3 className="text-foreground font-semibold">{t("cancel.how.t")}</h3>
            <p>{t("cancel.how.d")}</p>
          </div>
        </GlassCard>
      </section>
    </>
  );
}
