import { memo, useMemo } from "react";
import type { Point } from "./types";
import { pointsToSvgD } from "./utils";

interface Props {
  points: Point[];
  color: string;
  progress: number;
  id: string;
}

export const AnimatedRoute = memo(function AnimatedRoute({ points, color, progress, id }: Props) {
  const d = useMemo(() => pointsToSvgD(points), [points]);

  const approxLen = useMemo(() => {
    let len = 0;
    for (let i = 1; i < points.length; i++) {
      const dx = points[i].x - points[i - 1].x;
      const dy = points[i].y - points[i - 1].y;
      len += Math.sqrt(dx * dx + dy * dy);
    }
    return Math.max(len, 1);
  }, [points]);

  const offset = approxLen * (1 - progress);

  return (
    <g>
      {/* glow underlay */}
      <path
        d={d}
        stroke={color}
        strokeWidth={7}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.18 * progress}
        style={{ filter: "blur(4px)" }}
        strokeDasharray={approxLen}
        strokeDashoffset={offset}
      />
      {/* solid traveled portion */}
      <path
        d={d}
        stroke={color}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.88}
        strokeDasharray={approxLen}
        strokeDashoffset={offset}
      />
      {/* dashed ghost (un-traveled) */}
      <path
        d={d}
        stroke={color}
        strokeWidth={1.5}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.18}
        strokeDasharray="4 7"
      />
    </g>
  );
});
