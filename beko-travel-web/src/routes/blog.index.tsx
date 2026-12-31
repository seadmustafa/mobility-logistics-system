import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/beko/page-header";
import { Reveal } from "@/components/beko/primitives";
import { CITY_GUIDES, type GuidePage } from "@/lib/city-guides";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Travel guides — A day in every city — Beko Travel" },
      {
        name: "description",
        content:
          "A day in Trieste, Venice, Milan, Turin, Genoa, Geneva, Lyon and every other city served by Beko Travel coaches: what to see, eat and know.",
      },
      { property: "og:url", content: "/blog" },
    ],
    links: [{ rel: "canonical", href: "/blog" }],
  }),
  component: BlogIndex,
});

function GuideCard({ guide, index }: { guide: GuidePage; index: number }) {
  const { t, lang } = useI18n();
  const name = guide.city.title[lang];
  return (
    <Reveal delay={Math.min(index, 8) * 0.04}>
      <Link
        to="/blog/$slug"
        params={{ slug: guide.slug }}
        className="group block overflow-hidden rounded-2xl border border-border bg-card/40 transition hover:border-[var(--cyan)]/60"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-[oklch(0.2_0.03_260)]">
          <img
            src={guide.city.image.src}
            srcSet={guide.city.image.srcSet}
            alt=""
            loading={index < 6 ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            // A blocked or missing photo leaves the dark background instead of a broken image.
            onError={(e) => (e.currentTarget.style.display = "none")}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-transparent" />
          <span className="absolute top-3 right-3 rounded-md border border-white/40 bg-black/35 px-1.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
            €{guide.city.fare}
          </span>
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <h3
              className="text-lg font-bold leading-tight"
              style={{ fontFamily: "Georgia, serif" }}
            >
              {t("blog.dayIn").replace("{city}", name)}
            </h3>
            <p className="text-xs italic text-white/75">{guide.city.tagline[lang]}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 p-4">
          <p className="line-clamp-2 text-sm text-muted-foreground">{guide.text[lang].intro}</p>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--cyan)] transition group-hover:translate-x-1" />
        </div>
      </Link>
    </Reveal>
  );
}

function BlogIndex() {
  const { t } = useI18n();
  const lines = [
    { key: "blog.italy", guides: CITY_GUIDES.filter((g) => g.city.country === "IT") },
    { key: "blog.france", guides: CITY_GUIDES.filter((g) => g.city.country === "FR") },
  ];
  return (
    <>
      <PageHeader title={t("blog.title")} sub={t("blog.sub")} />
      <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        {lines.map((line) => (
          <section key={line.key} className="mb-14" aria-labelledby={line.key}>
            <h2 id={line.key} className="mb-6 text-2xl font-bold">
              {t(line.key)}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {line.guides.map((g, i) => (
                <GuideCard key={g.code} guide={g} index={i} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
