import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * The three coasts behind the homepage search: Italian Riviera, Albanian Riviera, French Riviera, left to right.
 * Three vertical slices on every screen: on desktop they fill the hero and the one under the pointer widens a
 * little while its photo drifts closer; on phones they form a strip above the headline. Each photo keeps its
 * subject in view with its own focal point.
 */
const PANELS = [
  {
    key: "it",
    image: "/images/riviera/italian-riviera",
    // the lighthouse on the rock
    focus: "48% 42%",
  },
  {
    key: "al",
    image: "/images/riviera/albanian-riviera",
    // the bay and the beach
    focus: "42% 72%",
  },
  {
    key: "fr",
    image: "/images/riviera/french-riviera",
    // the old port and the round tower
    focus: "58% 58%",
  },
] as const;

export function RivieraPanels({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <div
      className={cn("group/riviera flex flex-row gap-[2px] bg-[oklch(0.12_0.03_260)]", className)}
    >
      {PANELS.map((p, i) => (
        <figure
          key={p.key}
          className="relative h-[38svh] min-h-[240px] flex-1 overflow-hidden sm:h-[44svh] lg:h-auto lg:transition-[flex-grow] lg:duration-700 lg:ease-[cubic-bezier(.2,.8,.2,1)] lg:hover:flex-[1.35]"
        >
          <picture>
            {/* A panel is a third of the width (up to ~45% on hover): 800 px covers most screens,
                1600 px retina and large desktops. */}
            <source
              srcSet={`${p.image}-800.webp 800w, ${p.image}.webp 1600w`}
              sizes="(min-width: 1024px) 45vw, 34vw"
              type="image/webp"
            />
            <img
              src={`${p.image}.jpg`}
              alt={t(`riviera.${p.key}.alt`)}
              // All three panels are the first thing on the page: load them now, the middle one first.
              loading="eager"
              fetchPriority={i === 1 ? "high" : "auto"}
              decoding="async"
              style={{ objectPosition: p.focus }}
              className="absolute inset-0 h-full w-full scale-[1.03] object-cover transition duration-[1400ms] ease-out group-hover/riviera:brightness-[.78] motion-safe:hover:scale-[1.09] hover:!brightness-100"
            />
          </picture>
          {/* legibility: darker top for the label, darker bottom where the search card sits */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 via-45% to-black/0 lg:bg-gradient-to-b lg:from-black/55 lg:via-35% lg:to-black/10" />
          <figcaption className="absolute inset-x-2 bottom-3 text-white sm:inset-x-4 sm:bottom-5 lg:inset-x-6 lg:bottom-auto lg:top-24">
            <span className="inline-block rounded-full border border-white/25 bg-black/35 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] backdrop-blur-sm sm:px-2.5 sm:py-1 sm:text-[10px]">
              {t(`riviera.${p.key}.country`)}
            </span>
            <span className="mt-1.5 block font-display text-sm font-bold leading-tight drop-shadow sm:text-lg lg:mt-2 lg:text-2xl">
              {t(`riviera.${p.key}.title`)}
            </span>
            <span className="hidden text-sm text-white/85 drop-shadow sm:block">
              {t(`riviera.${p.key}.place`)}
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
