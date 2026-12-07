import { useCallback, useRef, useState } from "react";
import type { AnimationFrame } from "./hooks";
import { useAnimationLoop, useGPXRoute } from "./hooks";
import { AnimatedBus } from "./AnimatedBus";
import { AnimatedRoute } from "./AnimatedRoute";
import { VB_W, VB_H } from "./geo";
import {
  CITIES,
  ROUTE_SHKODRA_MILANO,
  ROUTE_MILANO_BARI,
  ROUTE_MILANO_PARIS,
  ROUTE_COLORS,
} from "./routes-data";
import type { BusState } from "./types";

const CITY_META: Array<{
  key: keyof typeof CITIES;
  label: string;
  color: string;
  anchor: "start" | "middle" | "end";
  dx: number;
  dy: number;
}> = [
  { key: "Shkodra", label: "SHKODËR", color: ROUTE_COLORS.blue, anchor: "end", dx: -10, dy: 4 },
  { key: "Milano", label: "MILANO", color: "#a78bfa", anchor: "middle", dx: 0, dy: -12 },
  { key: "Rome", label: "ROME", color: ROUTE_COLORS.green, anchor: "middle", dx: 0, dy: 14 },
  { key: "Bari", label: "BARI", color: ROUTE_COLORS.green, anchor: "start", dx: 10, dy: 4 },
  { key: "Lyon", label: "LYON", color: ROUTE_COLORS.orange, anchor: "middle", dx: 0, dy: 14 },
  { key: "Paris", label: "PARIS", color: ROUTE_COLORS.orange, anchor: "middle", dx: 0, dy: -12 },
];

export function LogisticsMap() {
  const gpxRoute = useGPXRoute(350);
  const stage1Path = gpxRoute ?? ROUTE_SHKODRA_MILANO;

  const [frame, setFrame] = useState<AnimationFrame>({
    stage: "stage1",
    buses: [],
    route1Progress: 0,
    route2AProgress: 0,
    route2BProgress: 0,
  });

  const lastUpdateRef = useRef(0);
  const onFrame = useCallback((f: AnimationFrame) => {
    const now = performance.now();
    if (now - lastUpdateRef.current > 33) {
      lastUpdateRef.current = now;
      setFrame(f);
    }
  }, []);

  useAnimationLoop(onFrame, stage1Path);

  const { buses, route1Progress, route2AProgress, route2BProgress, stage } = frame;
  const showRoute2 = stage === "stage2" || stage === "complete";

  return (
    <svg
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      className="w-full h-full"
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <defs>
        <filter id="lm-blur-sm">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
      </defs>

      {/* Route overlays */}
      {route1Progress > 0 && (
        <AnimatedRoute
          id="r1"
          points={stage1Path}
          color={ROUTE_COLORS.blue}
          progress={route1Progress}
        />
      )}
      {showRoute2 && (
        <>
          <AnimatedRoute
            id="r2a"
            points={ROUTE_MILANO_BARI}
            color={ROUTE_COLORS.green}
            progress={route2AProgress}
          />
          <AnimatedRoute
            id="r2b"
            points={ROUTE_MILANO_PARIS}
            color={ROUTE_COLORS.orange}
            progress={route2BProgress}
          />
        </>
      )}

      {/* City markers */}
      {CITY_META.map(({ key, label, color, anchor, dx, dy }) => {
        const city = CITIES[key];
        const isDestination =
          (key === "Bari" && route2AProgress > 0.9) ||
          (key === "Paris" && route2BProgress > 0.9) ||
          (key === "Milano" && route1Progress > 0.9);

        return (
          <g key={key}>
            {isDestination && (
              <circle cx={city.x} cy={city.y} r={12} fill={color} opacity={0.15}>
                <animate attributeName="r" values="6;18;6" dur="2s" repeatCount="indefinite" />
                <animate
                  attributeName="opacity"
                  values="0.7;0;0.7"
                  dur="2s"
                  repeatCount="indefinite"
                />
              </circle>
            )}
            {/* soft glow */}
            <circle
              cx={city.x}
              cy={city.y}
              r={9}
              fill={color}
              opacity={0.12}
              filter="url(#lm-blur-sm)"
            />
            {/* dot */}
            <circle cx={city.x} cy={city.y} r={4} fill={color} opacity={0.9} />
            <circle cx={city.x} cy={city.y} r={2} fill="white" opacity={0.9} />
            {/* label */}
            <text
              x={city.x + dx}
              y={city.y + dy}
              textAnchor={anchor}
              fontSize="8.5"
              fontWeight="700"
              fontFamily="'Space Grotesk', sans-serif"
              letterSpacing="1.4"
              fill={color}
              opacity={0.9}
            >
              {label}
            </text>
          </g>
        );
      })}

      {/* Buses */}
      {(buses as BusState[]).map((bus) => (
        <AnimatedBus key={bus.id} bus={bus} />
      ))}

      {/* Legend */}
      <g opacity={0.75}>
        <LegendItem
          x={14}
          y={VB_H - 34}
          color={ROUTE_COLORS.green}
          label="Shqipëri – Itali – Shqipëri"
        />
        <LegendItem
          x={14}
          y={VB_H - 16}
          color={ROUTE_COLORS.orange}
          label="Shqipëri – Francë – Shqipëri"
        />
      </g>
    </svg>
  );
}

function LegendItem({
  x,
  y,
  color,
  label,
}: {
  x: number;
  y: number;
  color: string;
  label: string;
}) {
  return (
    <g transform={`translate(${x},${y})`}>
      <line x1={0} y1={0} x2={14} y2={0} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      <circle cx={7} cy={0} r={2} fill={color} />
      <text
        x={20}
        y={4}
        fontSize="8.5"
        fontWeight="600"
        fontFamily="'Space Grotesk', sans-serif"
        fill={color}
      >
        {label}
      </text>
    </g>
  );
}
