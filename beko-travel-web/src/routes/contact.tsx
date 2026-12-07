import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Phone, MapPin, Instagram, MessageCircle, Send } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { BEKO } from "@/lib/beko";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard, Reveal } from "@/components/beko/primitives";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Beko Travel" },
      {
        name: "description",
        content: "Get in touch with Beko Travel. Office in Shkodër, Albania.",
      },
      { property: "og:url", content: "/contact" },
    ],
    links: [{ rel: "canonical", href: "/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { t } = useI18n();
  const [sent, setSent] = useState(false);
  return (
    <>
      <PageHeader title={t("contact.title")} sub={t("contact.sub")} />
      <section className="mx-auto max-w-6xl px-4 pb-20 grid lg:grid-cols-2 gap-6">
        <Reveal>
          <GlassCard hover={false}>
            <h3 className="font-display text-xl font-bold mb-4">{t("footer.contact")}</h3>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[var(--cyan)] shrink-0 mt-0.5" />
                <span>{t("contact.address")}</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-[var(--cyan)]" />
                <a href={`tel:${BEKO.phone}`} className="hover:text-[var(--cyan)]">
                  {BEKO.phone}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-[var(--cyan)]" />
                <a href={`mailto:${BEKO.email}`} className="hover:text-[var(--cyan)] break-all">
                  {BEKO.email}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Instagram className="h-5 w-5 text-[var(--cyan)]" />
                <a
                  href={BEKO.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[var(--cyan)]"
                >
                  @{BEKO.instagram}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <MessageCircle className="h-5 w-5 text-[var(--cyan)]" />
                <a
                  href={BEKO.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[var(--cyan)]"
                >
                  WhatsApp
                </a>
              </li>
            </ul>
            <div className="mt-6 pt-6 border-t border-border">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                {t("contact.hours")}
              </div>
              <div className="text-sm">{t("contact.hoursValue")}</div>
            </div>
            <div className="mt-4 rounded-2xl overflow-hidden border border-border aspect-video">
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
        <Reveal delay={0.1}>
          <GlassCard hover={false}>
            {sent ? (
              <div className="text-center py-10">
                <div className="h-14 w-14 mx-auto rounded-full bg-[var(--cyan)] grid place-items-center glow-primary">
                  <Send className="h-6 w-6 text-[oklch(0.14_0.03_260)]" />
                </div>
                <h3 className="mt-4 text-xl font-bold">{t("book.success.t")}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{t("book.success.d")}</p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
                className="grid gap-4"
              >
                <Field label={t("contact.name")}>
                  <input
                    required
                    className="w-full bg-background/40 border border-border rounded-xl px-4 py-3 outline-none focus:border-[var(--cyan)]"
                  />
                </Field>
                <Field label={t("book.email")}>
                  <input
                    type="email"
                    required
                    className="w-full bg-background/40 border border-border rounded-xl px-4 py-3 outline-none focus:border-[var(--cyan)]"
                  />
                </Field>
                <Field label={t("contact.message")}>
                  <textarea
                    rows={5}
                    required
                    className="w-full bg-background/40 border border-border rounded-xl px-4 py-3 outline-none focus:border-[var(--cyan)]"
                  />
                </Field>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--amber)] text-[oklch(0.18_0.03_30)] font-bold glow-amber"
                >
                  {t("contact.send")} <Send className="h-4 w-4" />
                </button>
              </form>
            )}
          </GlassCard>
        </Reveal>
      </section>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
