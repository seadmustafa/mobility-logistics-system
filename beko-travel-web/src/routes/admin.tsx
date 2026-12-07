import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { Lock } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard, Reveal } from "@/components/beko/primitives";

// Entry point for office staff ("Staff login" in the footer). Until the staff panel moves into this app,
// it forwards to the existing admin panel configured in VITE_ADMIN_URL.
const ADMIN_URL = (import.meta.env.VITE_ADMIN_URL as string | undefined) || "";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Staff — Beko Travel" }, { name: "robots", content: "noindex" }],
  }),
  component: StaffPage,
});

function StaffPage() {
  const { t } = useI18n();

  useEffect(() => {
    if (ADMIN_URL) window.location.assign(ADMIN_URL);
  }, []);

  return (
    <>
      <PageHeader title={t("staff.title")} sub={t("staff.desc")} />
      <section className="mx-auto max-w-sm px-4 pb-20">
        <Reveal>
          <GlassCard hover={false} className="text-center">
            <Lock className="mx-auto h-8 w-8 text-[var(--cyan)]" />
            {ADMIN_URL ? (
              <a
                href={ADMIN_URL}
                className="mt-4 inline-flex items-center justify-center rounded-xl bg-[var(--cyan)] px-5 py-2.5 font-semibold text-[oklch(0.14_0.03_260)]"
              >
                {t("staff.open")}
              </a>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">{t("staff.notConfigured")}</p>
            )}
          </GlassCard>
        </Reveal>
      </section>
    </>
  );
}
