import { memo, useRef } from "react";
import type { BusState } from "./types";

// Smoothly interpolate between two angles, always taking the shortest arc.
function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return current + diff * alpha;
}

export const AnimatedBus = memo(function AnimatedBus({ bus }: { bus: BusState }) {
  const { position, heading, opacity, glowIntensity, routeColor } = bus;

  // Per-instance heading smoothing — avoids jitter between path segments.
  const smoothRef = useRef(heading);
  smoothRef.current = lerpAngle(smoothRef.current, heading, 0.18);
  const h = smoothRef.current;

  return (
    <g transform={`translate(${position.x},${position.y})`} style={{ opacity }}>
      {/* outer glow */}
      {glowIntensity > 0 && (
        <circle
          r={20}
          fill={routeColor}
          opacity={0.16 * glowIntensity}
          style={{ filter: "blur(6px)" }}
        />
      )}

      {/*
        TOP-DOWN (bird's-eye) bus icon.
        Default orientation: front points RIGHT (+x direction).
        The bearing from atan2 uses the same convention, so rotation is correct
        for every travel direction without any offset adjustment.

        Layout (unrotated, front = right):
          ←  rear  |  body / windows  |  windshield  |  front bumper  →
      */}
      <g transform={`rotate(${h})`}>
        {/* soft drop shadow */}
        <rect
          x={-10}
          y={-4.5}
          width={22}
          height={9}
          rx={2.5}
          fill="black"
          opacity={0.22}
          transform="translate(2,2)"
          style={{ filter: "blur(2.5px)" }}
        />

        {/* main body */}
        <rect x={-11} y={-5} width={22} height={10} rx={2.5} fill={routeColor} />

        {/* rear cap (left) — slightly darker */}
        <rect x={-11} y={-5} width={3} height={10} rx={2.5} fill="rgba(0,0,0,0.22)" />

        {/* passenger window strip (body centre) */}
        <rect x={-7.5} y={-3.5} width={12} height={7} rx={1} fill="rgba(255,255,255,0.18)" />

        {/* window column dividers */}
        <line
          x1={-2.5}
          y1={-3.5}
          x2={-2.5}
          y2={3.5}
          stroke={routeColor}
          strokeWidth={1}
          opacity={0.55}
        />
        <line
          x1={2.5}
          y1={-3.5}
          x2={2.5}
          y2={3.5}
          stroke={routeColor}
          strokeWidth={1}
          opacity={0.55}
        />

        {/* windshield (front, right side) — glass tint */}
        <rect x={5} y={-4} width={4.5} height={8} rx={1.2} fill="rgba(190,230,255,0.82)" />

        {/* front bumper highlight */}
        <rect x={9.5} y={-5} width={1.5} height={10} rx={0.8} fill="rgba(255,255,255,0.28)" />

        {/* headlights — warm white, front corners */}
        <ellipse cx={11} cy={-3.6} rx={1.4} ry={0.9} fill="rgba(255,255,210,0.98)" />
        <ellipse cx={11} cy={3.6} rx={1.4} ry={0.9} fill="rgba(255,255,210,0.98)" />

        {/* tail lights — red glow, rear corners */}
        <ellipse cx={-11} cy={-3.8} rx={1} ry={0.7} fill="rgba(255,70,70,0.85)" />
        <ellipse cx={-11} cy={3.8} rx={1} ry={0.7} fill="rgba(255,70,70,0.85)" />
      </g>
    </g>
  );
});
