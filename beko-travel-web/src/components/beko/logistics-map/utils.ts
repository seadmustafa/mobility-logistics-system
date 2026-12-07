import type { Point } from "./types";

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function easeIn(t: number): number {
  return t * t * t;
}

export function bearing(a: Point, b: Point): number {
  return Math.atan2(b.y - a.y, b.x - a.x) * (180 / Math.PI);
}

export function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return a + diff * t;
}

// Walk a polyline at progress [0..1], returning position + heading.
export function samplePath(
  points: Point[],
  progress: number,
): { position: Point; heading: number } {
  if (points.length < 2) return { position: points[0] ?? { x: 0, y: 0 }, heading: 0 };

  const lengths: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    lengths.push(lengths[i - 1] + Math.sqrt(dx * dx + dy * dy));
  }
  const total = lengths[lengths.length - 1];
  const target = Math.min(progress, 1) * total;

  let seg = 0;
  for (let i = 1; i < lengths.length; i++) {
    if (lengths[i] >= target) {
      seg = i - 1;
      break;
    }
    seg = i - 1;
  }

  const segLen = (lengths[seg + 1] ?? lengths[seg]) - lengths[seg];
  const t = segLen > 0 ? (target - lengths[seg]) / segLen : 0;
  const a = points[seg];
  const b = points[seg + 1] ?? points[seg];

  return { position: lerpPoint(a, b, t), heading: bearing(a, b) };
}

// Catmull-Rom spline through control points
export function catmullRom(pts: Point[], segments = 20): Point[] {
  if (pts.length < 2) return pts;
  const result: Point[] = [];
  const ext = [pts[0], ...pts, pts[pts.length - 1]];
  for (let i = 1; i < ext.length - 2; i++) {
    const p0 = ext[i - 1],
      p1 = ext[i],
      p2 = ext[i + 1],
      p3 = ext[i + 2];
    for (let s = 0; s <= segments; s++) {
      const t = s / segments,
        t2 = t * t,
        t3 = t2 * t;
      result.push({
        x:
          0.5 *
          (2 * p1.x +
            (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y:
          0.5 *
          (2 * p1.y +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  return result;
}

export function pointsToSvgD(points: Point[]): string {
  if (!points.length) return "";
  return points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
}
