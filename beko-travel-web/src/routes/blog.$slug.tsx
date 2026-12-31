import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Lightbulb,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  UtensilsCrossed,
} from "lucide-react";
import { GlassCard, Reveal } from "@/components/beko/primitives";
import { CITY_GUIDES, guideBySlug, type GuidePage } from "@/lib/city-guides";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const guide = guideBySlug(params.slug);
    if (!guide) throw notFound();
    return { slug: guide.slug };
  },
  head: ({ params }) => {
    const guide = guideBySlug(params.slug);
    if (!guide) return {};
    const name = guide.city.title.en;
    return {
      meta: [
        { title: `A day in ${name} — Beko Travel guide` },
        { name: "description", content: guide.text.en.intro },
        { property: "og:title", content: `A day in ${name}` },
        { property: "og:image", content: guide.city.image.wide },
        { property: "og:url", content: `/blog/${guide.slug}` },
      ],
      links: [{ rel: "canonical", href: `/blog/${guide.slug}` }],
    };
  },
  component: GuidePageView,
});

const MOMENTS = [
  { key: "morning", icon: Sunrise },
  { key: "noon", icon: Sun },
  { key: "afternoon", icon: Sunset },
  { key: "evening", icon: Moon },
] as const;

function Neighbour({ guide, dir }: { guide: GuidePage | undefined; dir: "prev" | "next" }) {
  const { t, lang } = useI18n();
  if (!guide) return <span />;
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: guide.slug }}
      className={`group flex items-center gap-2 text-sm ${dir === "next" ? "justify-end text-right" : ""}`}
    >
      {dir === "prev" && <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" />}
      <span>
        <span className="block text-xs text-muted-foreground">{t(`blog.${dir}`)}</span>
        <span className="font-semibold">{guide.city.title[lang]}</span>
      </span>
      {dir === "next" && <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />}
    </Link>
  );
}

function GuidePageView() {
  const { slug } = Route.useLoaderData();
  const { t, lang } = useI18n();
  const index = CITY_GUIDES.findIndex((g) => g.slug === slug);
  const guide = CITY_GUIDES[index];
  const day = guide.text[lang];
  const name = guide.city.title[lang];
  const title = t("blog.dayIn").replace("{city}", name);

  return (
    <article>
      {/* Photo header */}
      <header className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-[oklch(0.2_0.03_260)] sm:aspect-[21/9]">
          <img
            src={guide.city.image.wide}
            alt=""
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            // A blocked or missing photo leaves the dark background instead of a broken image.
            onError={(e) => (e.currentTarget.style.display = "none")}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/10" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
            <Link
              to="/blog"
              className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 text-xs text-white backdrop-blur-sm hover:bg-black/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {t("blog.all")}
            </Link>
            <h1
              className="text-3xl font-bold text-white sm:text-5xl"
              style={{ fontFamily: "Georgia, serif" }}
            >
              {title}
            </h1>
            <p className="mt-2 text-base italic text-white/80 sm:text-lg">
              {guide.city.tagline[lang]}
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
        <Reveal>
          <p className="mt-8 text-lg leading-relaxed">{day.intro}</p>
        </Reveal>

        {/* The day, hour by hour */}
        <ol className="mt-10 space-y-6 border-l border-border pl-6">
          {MOMENTS.map(({ key, icon: Icon }, i) => (
            <Reveal key={key} delay={i * 0.05}>
              <li className="relative">
                <span className="absolute -left-[37px] top-0 grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-[var(--cyan)] to-[var(--violet)]">
                  <Icon className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                </span>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--cyan)]">
                  {t(`blog.${key}`)}
                </h2>
                <p className="mt-1 leading-relaxed text-muted-foreground">{day[key]}</p>
              </li>
            </Reveal>
          ))}
        </ol>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <GlassCard hover={false}>
            <UtensilsCrossed className="mb-3 h-5 w-5 text-[var(--amber)]" aria-hidden="true" />
            <h2 className="mb-2 font-semibold">{t("blog.taste")}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{day.taste}</p>
          </GlassCard>
          <GlassCard hover={false}>
            <Lightbulb className="mb-3 h-5 w-5 text-[var(--amber)]" aria-hidden="true" />
            <h2 className="mb-2 font-semibold">{t("blog.tip")}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{day.tip}</p>
          </GlassCard>
        </div>

        {/* Book the trip */}
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[var(--cyan)]/30 bg-[var(--cyan)]/5 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold">{t("blog.bookTitle").replace("{city}", name)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("blog.bookSub").replace("{fare}", `€${guide.city.fare}`)}
            </p>
          </div>
          <Link
            to="/book"
            search={{ dest: guide.code }}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[var(--cyan)] px-5 py-3 font-semibold text-[oklch(0.14_0.03_260)] transition hover:[box-shadow:var(--glow-primary)]"
          >
            {t("blog.book")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <nav
          className="mt-12 grid grid-cols-2 gap-4 border-t border-border pt-6"
          aria-label={t("blog.all")}
        >
          <Neighbour guide={CITY_GUIDES[index - 1]} dir="prev" />
          <Neighbour guide={CITY_GUIDES[index + 1]} dir="next" />
        </nav>

        <a
          href={guide.city.credit.href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 block text-[11px] text-muted-foreground/70 hover:text-muted-foreground"
        >
          {t("blog.photo")}: {guide.city.credit.label}
        </a>
      </div>
    </article>
  );
}
