import { memo } from "react";
import { pointsToSvgD } from "./utils";
import { VB_W, VB_H, MAP_SVG_RECT } from "./geo";
import {
  FRANCE,
  ITALY,
  SICILY,
  BALKANS,
  ALPINE_BLOCK,
  IBERIA,
  GERMANY_STRIP,
  GREECE,
  NORTH_AFRICA,
} from "./map-polygons";
import type { Point } from "./types";

const LAND_FILL = "oklch(0.235 0.032 240)"; // dark blue-slate
const LAND_STROKE = "oklch(0.36 0.055 230)"; // softer border
const SEA_COLOR = "oklch(0.13 0.045 250)"; // deep midnight navy

interface LandProps {
  points: Point[];
  opacity?: number;
}
const Land = memo(function Land({ points, opacity = 1 }: LandProps) {
  return (
    <path
      d={pointsToSvgD(points) + " Z"}
      fill={LAND_FILL}
      stroke={LAND_STROKE}
      strokeWidth={0.7}
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
});

export const MapBackground = memo(function MapBackground() {
  const { x, y, width, height } = MAP_SVG_RECT;

  return (
    <g>
      {/* Deep sea base */}
      <rect width={VB_W} height={VB_H} fill={SEA_COLOR} />

      {/* Land masses – drawn back to front */}
      <Land points={NORTH_AFRICA} opacity={0.55} />
      <Land points={IBERIA} opacity={0.85} />
      <Land points={GERMANY_STRIP} opacity={0.75} />
      <Land points={ALPINE_BLOCK} />
      <Land points={FRANCE} />
      <Land points={BALKANS} />
      <Land points={GREECE} opacity={0.85} />
      <Land points={ITALY} />
      <Land points={SICILY} />

      {/* ── Detailed road network overlay ─────────────────────────────────
          map.svg is a single-path equirectangular SVG generated from the
          GPX route (Shkodër → Milano).  It exactly covers the geographic
          extent stored in MAP_SVG_RECT.

          The SVG has black strokes on a transparent background.
          We wrap it in a <g style="mix-blend-mode:screen"> and apply
          filter:invert(1) so the black roads become white; the screen
          blend mode then makes the (now-black) background transparent
          while the white road lines glow through.
      ── */}
      <g style={{ mixBlendMode: "screen" }}>
        <image
          href="/map.svg"
          x={x}
          y={y}
          width={width}
          height={height}
          preserveAspectRatio="none"
          style={{
            filter: "invert(1) sepia(0.6) hue-rotate(165deg) saturate(1.8) opacity(0.35)",
          }}
        />
      </g>

      {/* Sea labels */}
      <text
        x={710}
        y={290}
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="500"
        letterSpacing="2"
        fontFamily="'Space Grotesk',sans-serif"
        fill="oklch(0.52 0.07 235)"
        opacity={0.55}
        transform="rotate(-22, 710, 290)"
      >
        ADRIATIC SEA
      </text>
      <text
        x={490}
        y={430}
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="500"
        letterSpacing="2"
        fontFamily="'Space Grotesk',sans-serif"
        fill="oklch(0.52 0.07 235)"
        opacity={0.45}
      >
        MEDITERRANEAN SEA
      </text>
      <text
        x={150}
        y={395}
        textAnchor="middle"
        fontSize="7"
        fontWeight="500"
        letterSpacing="1.5"
        fontFamily="'Space Grotesk',sans-serif"
        fill="oklch(0.52 0.07 235)"
        opacity={0.45}
        transform="rotate(-8, 150, 395)"
      >
        ATLANTIC OCEAN
      </text>
    </g>
  );
});
