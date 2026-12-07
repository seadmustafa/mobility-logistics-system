import { motion, useInView, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
export { LogisticsMap } from "./logistics-map/LogisticsMap";
export { TravelPostcardCarousel } from "./TravelPostcardCarousel";

export function GlassCard({
  className,
  children,
  hover = true,
}: {
  className?: string;
  children: React.ReactNode;
  hover?: boolean;
}) {
  return (
    <div
      className={cn(
        "glass rounded-2xl p-6 transition-all duration-300",
        hover && "hover:-translate-y-1 hover:[box-shadow:var(--glow-primary)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({
  to,
  suffix = "",
  duration = 1.8,
}: {
  to: number;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.floor(v).toLocaleString());
  useEffect(() => {
    if (inView) animate(mv, to, { duration, ease: "easeOut" });
  }, [inView, to, duration, mv]);
  useEffect(() => {
    return rounded.on("change", (v) => {
      if (ref.current) ref.current.textContent = v + suffix;
    });
  }, [rounded, suffix]);
  return <span ref={ref}>0{suffix}</span>;
}

export function RouteLineHero() {
  return (
    <svg viewBox="0 0 800 400" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="rline" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="oklch(0.82 0.15 210)" />
          <stop offset="50%" stopColor="oklch(0.7 0.22 280)" />
          <stop offset="100%" stopColor="oklch(0.78 0.17 45)" />
        </linearGradient>
        <radialGradient id="dot-glow">
          <stop offset="0%" stopColor="oklch(0.95 0.18 200)" />
          <stop offset="100%" stopColor="oklch(0.82 0.15 210 / 0)" />
        </radialGradient>
        <filter id="blur-sm">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      {/* faint country shapes */}
      <path
        d="M 130 110 Q 160 130 155 180 Q 165 230 140 280 Q 120 320 145 350"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 5"
        fill="none"
        opacity="0.25"
      />
      <path
        d="M 500 60 Q 540 90 560 150 Q 600 200 640 240 Q 680 290 670 340"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 5"
        fill="none"
        opacity="0.25"
      />
      {/* main route */}
      <path
        id="route"
        d="M 145 230 Q 280 120 420 200 T 660 230"
        stroke="url(#rline)"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        pathLength={1000}
        strokeDasharray="1000"
        strokeDashoffset="1000"
      >
        <animate attributeName="stroke-dashoffset" from="1000" to="0" dur="3s" fill="freeze" />
      </path>
      {/* glow underlay */}
      <path
        d="M 145 230 Q 280 120 420 200 T 660 230"
        stroke="url(#rline)"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
        opacity="0.35"
        filter="url(#blur-sm)"
      />
      {/* endpoints */}
      <g>
        <circle cx="145" cy="230" r="8" fill="oklch(0.82 0.15 210)" />
        <circle
          cx="145"
          cy="230"
          r="16"
          fill="none"
          stroke="oklch(0.82 0.15 210)"
          strokeWidth="1.5"
          opacity="0.5"
        >
          <animate attributeName="r" values="8;22;8" dur="2.4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0;0.7" dur="2.4s" repeatCount="indefinite" />
        </circle>
        <text
          x="145"
          y="258"
          textAnchor="middle"
          fontSize="11"
          fill="currentColor"
          fontFamily="'Space Grotesk',sans-serif"
          fontWeight="600"
        >
          SHKODËR
        </text>

        <circle cx="660" cy="230" r="8" fill="oklch(0.78 0.17 45)" />
        <circle
          cx="660"
          cy="230"
          r="16"
          fill="none"
          stroke="oklch(0.78 0.17 45)"
          strokeWidth="1.5"
          opacity="0.5"
        >
          <animate attributeName="r" values="8;22;8" dur="2.4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0;0.7" dur="2.4s" repeatCount="indefinite" />
        </circle>
        <text
          x="660"
          y="258"
          textAnchor="middle"
          fontSize="11"
          fill="currentColor"
          fontFamily="'Space Grotesk',sans-serif"
          fontWeight="600"
        >
          BARI
        </text>
      </g>
      {/* traveling dot */}
      <circle r="18" fill="url(#dot-glow)">
        <animateMotion
          dur="4.5s"
          repeatCount="indefinite"
          path="M 145 230 Q 280 120 420 200 T 660 230"
        />
      </circle>
      <circle r="4" fill="oklch(0.95 0.15 200)">
        <animateMotion
          dur="4.5s"
          repeatCount="indefinite"
          path="M 145 230 Q 280 120 420 200 T 660 230"
        />
      </circle>
    </svg>
  );
}

export function MiniRouteLine() {
  return (
    <svg viewBox="0 0 100 30" className="w-16 h-6" aria-hidden="true">
      <defs>
        <linearGradient id="mrl" x1="0" x2="1">
          <stop offset="0" stopColor="oklch(0.82 0.15 210)" />
          <stop offset="1" stopColor="oklch(0.78 0.17 45)" />
        </linearGradient>
      </defs>
      <path
        d="M 6 15 Q 30 4 50 15 T 94 15"
        stroke="url(#mrl)"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="6" cy="15" r="3" fill="oklch(0.82 0.15 210)" />
      <circle cx="94" cy="15" r="3" fill="oklch(0.78 0.17 45)" />
      <circle r="2.5" fill="oklch(0.95 0.15 200)">
        <animateMotion dur="3s" repeatCount="indefinite" path="M 6 15 Q 30 4 50 15 T 94 15" />
      </circle>
    </svg>
  );
}
