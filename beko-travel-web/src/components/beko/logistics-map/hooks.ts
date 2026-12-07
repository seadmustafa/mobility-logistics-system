import { useEffect, useRef, useCallback, useState } from "react";
import type { BusState, AnimationStage } from "./types";
import type { Point } from "./types";
import { samplePath, lerpAngle, easeInOut, easeOut, easeIn } from "./utils";
import { geo } from "./geo";
import {
  ROUTE_SHKODRA_MILANO,
  ROUTE_MILANO_BARI,
  ROUTE_MILANO_PARIS,
  ROUTE_COLORS,
} from "./routes-data";

// ── GPX loader ────────────────────────────────────────────────────────────
function downsample<T>(arr: T[], target: number): T[] {
  if (arr.length <= target) return arr;
  const step = arr.length / target;
  const out: T[] = [];
  for (let i = 0; i < target; i++) out.push(arr[Math.round(i * step)]);
  return out;
}

export function useGPXRoute(targetPoints = 350): Point[] | null {
  const [points, setPoints] = useState<Point[] | null>(null);

  useEffect(() => {
    fetch("/map.gpx")
      .then((r) => r.text())
      .then((xml) => {
        const doc = new DOMParser().parseFromString(xml, "application/xml");
        const trkpts = Array.from(doc.querySelectorAll("trkpt"));
        const raw: Point[] = trkpts.map((pt) => {
          const lat = parseFloat(pt.getAttribute("lat") ?? "0");
          const lon = parseFloat(pt.getAttribute("lon") ?? "0");
          return geo(lat, lon);
        });
        setPoints(downsample(raw, targetPoints));
      })
      .catch(() => {
        /* fall back to static route */
      });
  }, [targetPoints]);

  return points;
}

// ── Animation timing ──────────────────────────────────────────────────────
const STAGE1_MS = 6000;
const PAUSE_MS = 900;
const FADE_MS = 500;
const STAGE2_MS = 6500;
const HOLD_MS = 1800;
const LOOP_MS = 600;

export interface AnimationFrame {
  stage: AnimationStage;
  buses: BusState[];
  route1Progress: number;
  route2AProgress: number;
  route2BProgress: number;
}

type OnFrame = (frame: AnimationFrame) => void;

export function useAnimationLoop(onFrame: OnFrame, stage1Path: Point[]) {
  const rafRef = useRef<number>(0);
  const startRef = useRef<number | null>(null);
  const onFrameRef = useRef(onFrame);
  const pathRef = useRef(stage1Path);
  onFrameRef.current = onFrame;
  pathRef.current = stage1Path;

  const tick = useCallback((now: number) => {
    if (startRef.current === null) startRef.current = now;
    const elapsed = now - startRef.current;

    const cycle = STAGE1_MS + PAUSE_MS + FADE_MS + STAGE2_MS + HOLD_MS + LOOP_MS;
    const t = elapsed % cycle;

    let stage: AnimationStage = "stage1";
    let route1Progress = 0;
    let route2AProgress = 0;
    let route2BProgress = 0;
    const buses: BusState[] = [];

    if (t < STAGE1_MS) {
      // ── Stage 1: single bus ──────────────────────────────────────────
      stage = "stage1";
      const raw = t / STAGE1_MS;
      const p = easeInOut(raw);
      route1Progress = p;

      const { position, heading } = samplePath(pathRef.current, p);
      buses.push({
        id: "bus1",
        position,
        heading,
        opacity: raw < 0.04 ? easeOut(raw / 0.04) : 1,
        glowIntensity: 1,
        routeColor: ROUTE_COLORS.blue,
        progress: p,
        pathIndex: 0,
        active: true,
      });
    } else if (t < STAGE1_MS + PAUSE_MS) {
      // ── Pause at Milano ──────────────────────────────────────────────
      stage = "pause";
      route1Progress = 1;
      const { position, heading } = samplePath(pathRef.current, 1);
      buses.push({
        id: "bus1",
        position,
        heading,
        opacity: 1,
        glowIntensity: 0.35,
        routeColor: ROUTE_COLORS.blue,
        progress: 1,
        pathIndex: 0,
        active: false,
      });
    } else if (t < STAGE1_MS + PAUSE_MS + FADE_MS) {
      // ── Fade out bus 1 ───────────────────────────────────────────────
      stage = "pause";
      route1Progress = 1;
      const ft = (t - STAGE1_MS - PAUSE_MS) / FADE_MS;
      const { position, heading } = samplePath(pathRef.current, 1);
      buses.push({
        id: "bus1",
        position,
        heading,
        opacity: 1 - easeIn(ft),
        glowIntensity: 0,
        routeColor: ROUTE_COLORS.blue,
        progress: 1,
        pathIndex: 0,
        active: false,
      });
    } else {
      // ── Stage 2: two buses ───────────────────────────────────────────
      const s2t = t - STAGE1_MS - PAUSE_MS - FADE_MS;
      route1Progress = 1;

      if (s2t < STAGE2_MS) {
        stage = "stage2";
        const raw = s2t / STAGE2_MS;
        const p = easeInOut(raw);
        route2AProgress = p;
        route2BProgress = p;

        const fadeEdge = (v: number) =>
          v < 0.04 ? easeOut(v / 0.04) : v > 0.96 ? easeIn((1 - v) / 0.04) : 1;

        const a = samplePath(ROUTE_MILANO_BARI, p);
        buses.push({
          id: "busA",
          position: a.position,
          heading: a.heading,
          opacity: fadeEdge(raw),
          glowIntensity: 1,
          routeColor: ROUTE_COLORS.green,
          progress: p,
          pathIndex: 1,
          active: true,
        });

        const b = samplePath(ROUTE_MILANO_PARIS, p);
        buses.push({
          id: "busB",
          position: b.position,
          heading: b.heading,
          opacity: fadeEdge(raw),
          glowIntensity: 1,
          routeColor: ROUTE_COLORS.orange,
          progress: p,
          pathIndex: 2,
          active: true,
        });
      } else {
        stage = "complete";
        route2AProgress = 1;
        route2BProgress = 1;
      }
    }

    onFrameRef.current({
      stage,
      buses,
      route1Progress,
      route2AProgress,
      route2BProgress,
    });
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [tick]);
}

export function useSmoothHeading(targetHeading: number, alpha = 0.12) {
  const ref = useRef(targetHeading);
  ref.current = lerpAngle(ref.current, targetHeading, alpha);
  return ref.current;
}
