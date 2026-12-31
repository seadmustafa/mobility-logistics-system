import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { guideByCode } from "@/lib/city-guides";
import { DESTINATION_POSTCARDS, type DestinationPostcard } from "@/lib/destinations";
import { cn } from "@/lib/utils";

// flagcdn.com provides reliable SVG flags by ISO 3166-1 alpha-2 code — works on all platforms including Windows
const flagSrc = (flag: DestinationPostcard["flag"]) => `https://flagcdn.com/${flag}.svg`;

const LINES: { country: "IT" | "FR"; key: string }[] = [
  { country: "IT", key: "country.italy" },
  { country: "FR", key: "country.france" },
];

interface CardDims {
  w: number;
  h: number;
  step: number;
}

const SPRING = { type: "spring" as const, stiffness: 300, damping: 30 };
const EASE_SMOOTH = [0.25, 0.46, 0.45, 0.94] as const;

// Soft breathing glow for the active flag
const FLAG_GLOW_ACTIVE = [
  "drop-shadow(0 0 6px rgba(255,255,255,0.55)) drop-shadow(0 0 14px rgba(255,255,255,0.30))",
  "drop-shadow(0 0 10px rgba(255,255,255,0.90)) drop-shadow(0 0 22px rgba(255,255,255,0.50))",
  "drop-shadow(0 0 6px rgba(255,255,255,0.55)) drop-shadow(0 0 14px rgba(255,255,255,0.30))",
];
const FLAG_GLOW_IDLE = "drop-shadow(0 0 4px rgba(255,255,255,0.35))";

function resolveCardDims(width: number): CardDims {
  if (width < 480) return { w: 145, h: 204, step: 108 };
  if (width < 768) return { w: 168, h: 236, step: 128 };
  return { w: 200, h: 280, step: 152 };
}

function cardMotion(offset: number) {
  const abs = Math.abs(offset);
  return {
    scale: Math.max(0.52, 1 - abs * 0.13),
    rotateY: -offset * 22,
    z: -abs * 112,
    opacity: Math.max(0, 1 - abs * 0.22),
  };
}

function glowBackground(rgb: string): string {
  return `radial-gradient(ellipse at 50% 40%, rgba(${rgb},0.42) 0%, rgba(${rgb},0.14) 58%, transparent 100%)`;
}

/**
 * A drawn postcard (gradient, stamp and city initial) with the photo fading in on top once it has loaded,
 * so a slow or blocked photo never shows a broken image. Cards near the centre load at once (the active one
 * first); the rest are lazy. A photo already in the browser cache shows without the fade.
 */
function PostcardImage({
  dest,
  title,
  near,
  active,
}: {
  dest: DestinationPostcard;
  title: string;
  near: boolean;
  active: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth > 0) setLoaded(true);
  }, []);
  return (
    <div className="relative h-full w-full" role="img" aria-label={title}>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center"
        style={{
          background: `linear-gradient(160deg, rgba(${dest.glow},0.95) 0%, rgba(${dest.glow},0.55) 55%, rgba(10,14,30,0.95) 100%)`,
        }}
        aria-hidden="true"
      >
        <span className="grid h-14 w-12 place-items-center rounded-sm border-2 border-dashed border-white/50 text-2xl font-bold text-white/90">
          {title.charAt(0)}
        </span>
        <span className="text-[10px] uppercase tracking-[0.3em] text-white/70">Beko Travel</span>
      </div>
      {!failed && (
        <img
          ref={img}
          src={dest.image.src}
          srcSet={dest.image.srcSet}
          alt=""
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-300",
            loaded ? "opacity-100" : "opacity-0",
          )}
          draggable={false}
          loading={near ? "eager" : "lazy"}
          fetchPriority={active ? "high" : "auto"}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

/**
 * Once the carousel is on screen, warms the browser cache with the photos of the line shown, so moving to
 * the next postcard never waits for the network.
 */
function usePrefetchPhotos(
  section: React.RefObject<HTMLElement | null>,
  cards: DestinationPostcard[],
) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = section.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [section]);
  useEffect(() => {
    if (!visible) return;
    const warm = () =>
      cards.forEach((d) => {
        const image = new Image();
        image.decoding = "async";
        image.referrerPolicy = "no-referrer";
        image.srcset = d.image.srcSet;
        image.src = d.image.src;
      });
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number })
      .requestIdleCallback;
    if (idle) idle(warm);
    else setTimeout(warm, 200);
  }, [visible, cards]);
}

export function TravelPostcardCarousel() {
  const { t, lang } = useI18n();
  const [country, setCountry] = useState<"IT" | "FR">("IT");
  const cards = useMemo(
    () => DESTINATION_POSTCARDS.filter((d) => d.country === country),
    [country],
  );
  const sectionRef = useRef<HTMLElement>(null);
  usePrefetchPhotos(sectionRef, cards);
  const middle = Math.floor((cards.length - 1) / 2);
  const [activeIndex, setActiveIndex] = useState(middle);
  const [dims, setDims] = useState<CardDims>({ w: 200, h: 280, step: 152 });
  const dragStartX = useRef(0);
  const dragging = useRef(false);

  useEffect(() => {
    function sync() {
      setDims(resolveCardDims(window.innerWidth));
    }
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  const last = cards.length - 1;
  const goTo = useCallback((i: number) => setActiveIndex(Math.max(0, Math.min(last, i))), [last]);
  const goPrev = useCallback(() => setActiveIndex((i) => Math.max(0, i - 1)), []);
  const goNext = useCallback(() => setActiveIndex((i) => Math.min(last, i + 1)), [last]);

  const switchLine = (c: "IT" | "FR") => {
    if (c === country) return;
    const next = DESTINATION_POSTCARDS.filter((d) => d.country === c);
    setCountry(c);
    setActiveIndex(Math.floor((next.length - 1) / 2));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    dragStartX.current = e.clientX;
    dragging.current = false;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (Math.abs(e.clientX - dragStartX.current) > 6) dragging.current = true;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const delta = dragStartX.current - e.clientX;
    if (Math.abs(delta) > 44) {
      if (delta > 0) goNext();
      else goPrev();
    }
  };

  const active = cards[Math.min(activeIndex, last)];
  const titleOf = (d: DestinationPostcard) => d.title[lang];
  const guide = guideByCode(active.code);

  return (
    <section ref={sectionRef} className="relative overflow-hidden py-20">
      {/* Per-city atmospheric glow — cross-fades on navigation */}
      {cards.map((d, i) => (
        <motion.div
          key={d.code}
          className="absolute inset-0 pointer-events-none"
          animate={{ opacity: i === activeIndex ? 1 : 0 }}
          transition={{ duration: 0.9, ease: "easeInOut" }}
          style={{ background: glowBackground(d.glow) }}
        />
      ))}

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        {/* Section header */}
        <div className="text-center mb-8">
          <p className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground mb-3">
            {t("carousel.label")}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold">{t("carousel.title")}</h2>
          <p className="mt-2 text-muted-foreground text-sm">{t("carousel.sub")}</p>
        </div>

        {/* Line switch: Italy / France */}
        <div className="mb-10 flex justify-center gap-2" role="tablist">
          {LINES.map((l) => (
            <button
              key={l.country}
              type="button"
              role="tab"
              aria-selected={country === l.country}
              onClick={() => switchLine(l.country)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition",
                country === l.country
                  ? "bg-[var(--cyan)] text-[oklch(0.14_0.03_260)]"
                  : "glass text-muted-foreground hover:text-foreground",
              )}
            >
              <img
                src={flagSrc(l.country === "IT" ? "it" : "fr")}
                alt=""
                className="h-3.5 w-5 rounded-[2px] object-cover"
                draggable={false}
              />
              {t(l.key)}
            </button>
          ))}
        </div>

        {/* 3-D coverflow */}
        <div
          className="relative select-none touch-pan-y"
          style={{ height: dims.h, perspective: "1100px" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          {cards.map((dest, i) => {
            const offset = i - activeIndex;
            // Cards far from the centre are invisible anyway: skip them to keep 21 cards cheap.
            if (Math.abs(offset) > 5) return null;
            const { scale, rotateY, z, opacity } = cardMotion(offset);
            const x = offset * dims.step;
            const zIndex = Math.max(0, 20 - Math.round(Math.abs(offset)));
            const isActive = offset === 0;
            const title = titleOf(dest);

            return (
              <motion.div
                key={dest.code}
                className="absolute top-0"
                style={{
                  left: "50%",
                  width: dims.w,
                  height: dims.h,
                  marginLeft: -dims.w / 2,
                  zIndex,
                  cursor: isActive ? "default" : "pointer",
                }}
                initial={false}
                animate={{ scale, rotateY, x, z, opacity }}
                transition={SPRING}
                onClick={() => {
                  if (!dragging.current) goTo(i);
                }}
              >
                {/* Postcard */}
                <div className="w-full h-full rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10 relative bg-[oklch(0.2_0.03_260)]">
                  <PostcardImage
                    dest={dest}
                    title={title}
                    near={Math.abs(offset) <= 2}
                    active={isActive}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />

                  {/* Flag badge */}
                  <div className="absolute top-3 left-3">
                    <motion.span
                      className="block leading-none"
                      animate={{ filter: isActive ? FLAG_GLOW_ACTIVE : FLAG_GLOW_IDLE }}
                      transition={
                        isActive
                          ? { duration: 2.4, repeat: Infinity, ease: "easeInOut" }
                          : { duration: 0.4 }
                      }
                    >
                      <img
                        src={flagSrc(dest.flag)}
                        alt=""
                        className="w-7 h-5 object-cover rounded-sm"
                        draggable={false}
                      />
                    </motion.span>
                  </div>

                  {/* Fare stamp */}
                  <div className="absolute top-3 right-3 rounded-md border border-white/40 bg-black/35 px-1.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
                    €{dest.fare}
                  </div>

                  {/* City name on card */}
                  <div className="absolute bottom-3 left-3 right-3">
                    <p
                      className="text-white font-bold leading-tight"
                      style={{ fontSize: dims.w < 170 ? 13 : 15, fontFamily: "Georgia, serif" }}
                    >
                      {title}
                    </p>
                    <p className="text-white/65 text-[10px] mt-0.5 italic">{dest.tagline[lang]}</p>
                  </div>
                </div>

                {/* Active ring */}
                <div
                  className={`absolute inset-0 rounded-2xl pointer-events-none transition-all duration-500 ${
                    isActive
                      ? "ring-2 ring-white/30 shadow-[0_0_40px_rgba(255,255,255,0.08)]"
                      : "ring-0"
                  }`}
                />
              </motion.div>
            );
          })}
        </div>

        {/* City info — vertical fade only, never slides horizontally */}
        <div className="mt-10 text-center" style={{ minHeight: 176 }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={active.code}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.38, ease: EASE_SMOOTH }}
              className="flex flex-col items-center"
            >
              <motion.img
                src={flagSrc(active.flag)}
                alt=""
                className="w-14 h-10 object-cover rounded mb-3 shadow-lg"
                draggable={false}
                animate={{ filter: FLAG_GLOW_ACTIVE }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              />

              <h3
                className="text-4xl sm:text-5xl font-bold text-foreground mb-2"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                {titleOf(active)}
              </h3>
              <p className="text-muted-foreground text-sm italic mb-5">{active.tagline[lang]}</p>

              <div className="flex items-center justify-center gap-5">
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">
                    {t("prices.oneWay")}
                  </p>
                  <p className="text-2xl font-bold text-[var(--amber)]">€{active.fare}</p>
                </div>
                <Link
                  to="/book"
                  search={{ dest: active.code }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-sm font-semibold text-white hover:bg-white/20 hover:border-white/35 transition"
                >
                  {t("carousel.cta")} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {guide && (
                <Link
                  to="/blog/$slug"
                  params={{ slug: guide.slug }}
                  className="mt-3 text-sm font-medium text-[var(--cyan)] hover:underline"
                >
                  {t("blog.dayIn").replace("{city}", titleOf(active))} →
                </Link>
              )}
              <a
                href={active.credit.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 text-[10px] text-muted-foreground/70 hover:text-muted-foreground"
              >
                {t("carousel.photo")}: {active.credit.label}
              </a>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-center gap-4 mt-6">
          <button
            onClick={goPrev}
            disabled={activeIndex === 0}
            className="h-9 w-9 shrink-0 rounded-full glass grid place-items-center hover:text-[var(--cyan)] transition disabled:opacity-25 disabled:cursor-not-allowed"
            aria-label={t("carousel.prev")}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-[70vw]">
            {cards.map((d, i) => (
              <motion.button
                key={d.code}
                onClick={() => goTo(i)}
                animate={{
                  width: i === activeIndex ? 20 : 7,
                  opacity: i === activeIndex ? 1 : 0.38,
                }}
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
                className={`h-[7px] rounded-full ${i === activeIndex ? "bg-[var(--cyan)]" : "bg-white/50"}`}
                aria-label={titleOf(d)}
                aria-current={i === activeIndex}
              />
            ))}
          </div>

          <button
            onClick={goNext}
            disabled={activeIndex === last}
            className="h-9 w-9 shrink-0 rounded-full glass grid place-items-center hover:text-[var(--cyan)] transition disabled:opacity-25 disabled:cursor-not-allowed"
            aria-label={t("carousel.next")}
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
