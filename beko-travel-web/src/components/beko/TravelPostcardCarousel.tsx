import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface Destination {
  city: string;
  country: "Italy" | "France";
  tagline: string;
  startingPrice: number;
  gradientBg: string;
  imageUrl: string;
}

// flagcdn.com provides reliable SVG flags by ISO 3166-1 alpha-2 code — works on all platforms including Windows
const FLAG_SRC: Record<string, string> = {
  Italy: "https://flagcdn.com/it.svg",
  France: "https://flagcdn.com/fr.svg",
};

// Index 4 (Genoa) = centre of 10 — cards visible on both sides on load
const INITIAL_INDEX = 4;

const DESTINATIONS: Destination[] = [
  {
    city: "Rome",
    country: "Italy",
    tagline: "The Eternal City",
    startingPrice: 65,
    gradientBg:
      "radial-gradient(ellipse at 50% 40%, rgba(186,46,36,0.42) 0%, rgba(100,16,16,0.16) 58%, transparent 100%)",
    imageUrl: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=600&h=800&fit=crop&q=80",
  },
  {
    city: "Milan",
    country: "Italy",
    tagline: "City of Fashion & Design",
    startingPrice: 95,
    gradientBg:
      "radial-gradient(ellipse at 50% 40%, rgba(50,50,115,0.42) 0%, rgba(22,22,75,0.16) 58%, transparent 100%)",
    imageUrl:
      "https://images.unsplash.com/photo-1513581166391-887a96ddeafd?w=600&h=800&fit=crop&q=80",
  },
  {
    city: "Venice",
    country: "Italy",
    tagline: "City of Canals",
    startingPrice: 80,
    gradientBg:
      "radial-gradient(ellipse at 50% 40%, rgba(18,82,165,0.42) 0%, rgba(8,40,100,0.16) 58%, transparent 100%)",
    imageUrl:
      "https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?w=600&h=800&fit=crop&q=80",
  },
  {
    city: "Florence",
    country: "Italy",
    tagline: "Birthplace of the Renaissance",
    startingPrice: 85,
    gradientBg:
      "radial-gradient(ellipse at 50% 40%, rgba(162,92,16,0.42) 0%, rgba(92,50,6,0.16) 58%, transparent 100%)",
    imageUrl:
      "https://tourismmedia.italia.it/is/image/mitur/20210401173629-firenze-toscana-gettyimages-1145040590-2?wid=800&hei=1067&fit=constrain,1&fmt=webp",
  },
  {
    city: "Genoa",
    country: "Italy",
    tagline: "La Superba",
    startingPrice: 70,
    gradientBg:
      "radial-gradient(ellipse at 50% 40%, rgba(16,105,68,0.42) 0%, rgba(6,58,36,0.16) 58%, transparent 100%)",
    imageUrl:
      "https://c4.wallpaperflare.com/wallpaper/588/238/566/sea-sky-coast-bogliasco-wallpaper-preview.jpg",
  },
  {
    city: "Turin",
    country: "Italy",
    tagline: "Italy's Royal Capital",
    startingPrice: 90,
    gradientBg:
      "radial-gradient(ellipse at 50% 40%, rgba(62,28,112,0.42) 0%, rgba(34,12,68,0.16) 58%, transparent 100%)",
    imageUrl:
      "https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=600&h=800&fit=crop&q=80",
  },
  {
    city: "Paris",
    country: "France",
    tagline: "The City of Light",
    startingPrice: 120,
    gradientBg:
      "radial-gradient(ellipse at 50% 40%, rgba(36,36,86,0.44) 0%, rgba(16,16,56,0.16) 58%, transparent 100%)",
    imageUrl:
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&h=800&fit=crop&q=80",
  },
  {
    city: "Lyon",
    country: "France",
    tagline: "Capital of French Gastronomy",
    startingPrice: 110,
    gradientBg:
      "radial-gradient(ellipse at 50% 40%, rgba(162,90,6,0.42) 0%, rgba(105,55,2,0.16) 58%, transparent 100%)",
    imageUrl: "https://images.unsplash.com/photo-1547981609-4b6bfe67ca0b?w=600&h=800&fit=crop&q=80",
  },
  {
    city: "Nice",
    country: "France",
    tagline: "Pearl of the Côte d'Azur",
    startingPrice: 130,
    gradientBg:
      "radial-gradient(ellipse at 50% 40%, rgba(0,120,184,0.42) 0%, rgba(0,68,128,0.16) 58%, transparent 100%)",
    imageUrl:
      "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=600&h=800&fit=crop&q=80",
  },
  {
    city: "Marseille",
    country: "France",
    tagline: "Gateway to the Mediterranean",
    startingPrice: 115,
    gradientBg:
      "radial-gradient(ellipse at 50% 40%, rgba(6,78,136,0.42) 0%, rgba(2,42,88,0.16) 58%, transparent 100%)",
    imageUrl:
      "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?w=600&h=800&fit=crop&q=80",
  },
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

export function TravelPostcardCarousel() {
  const { t } = useI18n();
  const [activeIndex, setActiveIndex] = useState(INITIAL_INDEX);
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

  const goTo = useCallback(
    (i: number) => setActiveIndex(Math.max(0, Math.min(DESTINATIONS.length - 1, i))),
    [],
  );
  const goPrev = useCallback(() => setActiveIndex((i) => Math.max(0, i - 1)), []);
  const goNext = useCallback(
    () => setActiveIndex((i) => Math.min(DESTINATIONS.length - 1, i + 1)),
    [],
  );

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

  const active = DESTINATIONS[activeIndex];

  return (
    <section className="relative overflow-hidden py-20">
      {/* Per-city atmospheric glow — cross-fades on navigation */}
      {DESTINATIONS.map((d, i) => (
        <motion.div
          key={d.city}
          className="absolute inset-0 pointer-events-none"
          animate={{ opacity: i === activeIndex ? 1 : 0 }}
          transition={{ duration: 0.9, ease: "easeInOut" }}
          style={{ background: d.gradientBg }}
        />
      ))}

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        {/* Section header */}
        <div className="text-center mb-10">
          <p className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground mb-3">
            {t("carousel.label")}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold">{t("carousel.title")}</h2>
          <p className="mt-2 text-muted-foreground text-sm">{t("carousel.sub")}</p>
        </div>

        {/* 3-D coverflow */}
        <div
          className="relative select-none touch-pan-y"
          style={{ height: dims.h, perspective: "1100px" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          {DESTINATIONS.map((dest, i) => {
            const offset = i - activeIndex;
            const { scale, rotateY, z, opacity } = cardMotion(offset);
            const x = offset * dims.step;
            const zIndex = Math.max(0, 20 - Math.round(Math.abs(offset)));
            const isActive = offset === 0;

            return (
              <motion.div
                key={dest.city}
                className="absolute top-0"
                style={{
                  left: "50%",
                  width: dims.w,
                  height: dims.h,
                  marginLeft: -dims.w / 2,
                  zIndex,
                  cursor: isActive ? "default" : "pointer",
                }}
                animate={{ scale, rotateY, x, z, opacity }}
                transition={SPRING}
                onClick={() => {
                  if (!dragging.current) goTo(i);
                }}
              >
                {/* Postcard */}
                <div className="w-full h-full rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10 relative">
                  <img
                    src={dest.imageUrl}
                    alt={dest.city}
                    className="w-full h-full object-cover"
                    draggable={false}
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent" />

                  {/* Flag badge — glowing emoji replaces country text */}
                  <div className="absolute top-3 left-3">
                    <motion.span
                      className="text-xl leading-none"
                      animate={{
                        filter: isActive ? FLAG_GLOW_ACTIVE : FLAG_GLOW_IDLE,
                      }}
                      transition={
                        isActive
                          ? { duration: 2.4, repeat: Infinity, ease: "easeInOut" }
                          : { duration: 0.4 }
                      }
                    >
                      <img
                        src={FLAG_SRC[dest.country]}
                        alt={dest.country}
                        className="w-7 h-5 object-cover rounded-sm"
                        draggable={false}
                      />
                    </motion.span>
                  </div>

                  {/* City name on card */}
                  <div className="absolute bottom-3 left-3 right-3">
                    <p
                      className="text-white font-bold leading-tight"
                      style={{ fontSize: dims.w < 170 ? 13 : 15, fontFamily: "Georgia, serif" }}
                    >
                      {t(`dest.${dest.city.toLowerCase()}.city`)}
                    </p>
                    <p className="text-white/60 text-[10px] mt-0.5 italic">
                      {t(`dest.${dest.city.toLowerCase()}.tagline`)}
                    </p>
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
        <div className="mt-10 text-center" style={{ minHeight: 156 }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.38, ease: EASE_SMOOTH }}
              className="flex flex-col items-center"
            >
              {/* Glowing flag — large, pulsing, above city name */}
              <motion.img
                src={FLAG_SRC[active.country]}
                alt={active.country}
                className="w-14 h-10 object-cover rounded mb-3 shadow-lg"
                draggable={false}
                animate={{ filter: FLAG_GLOW_ACTIVE }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              />

              <h3
                className="text-4xl sm:text-5xl font-bold text-foreground mb-2"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                {t(`dest.${active.city.toLowerCase()}.city`)}
              </h3>
              <p className="text-muted-foreground text-sm italic mb-5">
                {t(`dest.${active.city.toLowerCase()}.tagline`)}
              </p>

              <div className="flex items-center justify-center gap-5">
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">
                    {t("carousel.from")}
                  </p>
                  <p className="text-2xl font-bold text-[var(--amber)]">€{active.startingPrice}</p>
                </div>
                <Link
                  to="/book"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-sm font-semibold text-white hover:bg-white/20 hover:border-white/35 transition"
                >
                  {t("carousel.cta")} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-center gap-4 mt-8">
          <button
            onClick={goPrev}
            disabled={activeIndex === 0}
            className="h-9 w-9 rounded-full glass grid place-items-center hover:text-[var(--cyan)] transition disabled:opacity-25 disabled:cursor-not-allowed"
            aria-label="Previous"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5">
            {DESTINATIONS.map((_, i) => (
              <motion.button
                key={i}
                onClick={() => goTo(i)}
                animate={{
                  width: i === activeIndex ? 24 : 8,
                  opacity: i === activeIndex ? 1 : 0.38,
                }}
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
                className={`h-2 rounded-full ${i === activeIndex ? "bg-[var(--cyan)]" : "bg-white/50"}`}
                aria-label={DESTINATIONS[i].city}
              />
            ))}
          </div>

          <button
            onClick={goNext}
            disabled={activeIndex === DESTINATIONS.length - 1}
            className="h-9 w-9 rounded-full glass grid place-items-center hover:text-[var(--cyan)] transition disabled:opacity-25 disabled:cursor-not-allowed"
            aria-label="Next"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
