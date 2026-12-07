import { geo } from "./geo";
import { catmullRom } from "./utils";
import type { Point } from "./types";

// ── City positions (real lat/lon → SVG px) ────────────────────────────────
export const CITIES = {
  Shkodra: geo(42.0682, 19.5122),
  Milano: geo(45.4654, 9.1859),
  Rome: geo(41.9028, 12.4964),
  Bari: geo(41.1177, 16.8719),
  Lyon: geo(45.764, 4.8357),
  Paris: geo(48.8566, 2.3522),
  // Stage 2 waypoints
  Florence: geo(43.7696, 11.2558),
  Turin: geo(45.0703, 7.6869),
  Dijon: geo(47.3215, 5.0415),
} satisfies Record<string, Point>;

export const ROUTE_COLORS = {
  blue: "#38bdf8",
  green: "#4ade80",
  orange: "#fb923c",
};

// ── Stage 1: Shkodër → Milano (north through Montenegro/Bosnia/Croatia) ────
// Control points match actual GPX waypoints sampled from the route.
// Route goes NORTH the entire way — no southward dips.
const stage1Ctrl: Point[] = [
  geo(42.068, 19.512), // Shkodër (start)
  geo(42.328, 19.439), // North Albania
  geo(42.612, 19.028), // Bar / Budva (Montenegro coast)
  geo(42.768, 18.884), // North of Podgorica (Montenegro)
  geo(42.762, 18.54), // Bosnia-Herzegovina border
  geo(43.027, 18.331), // Central Bosnia-Herzegovina
  geo(43.09, 17.906), // Mostar region
  geo(43.351, 17.119), // Near Ploče (Dalmatia approach)
  geo(43.718, 15.987), // Šibenik (Croatia Dalmatian coast)
  geo(44.565, 15.427), // Gospić / Karlovac area
  geo(45.013, 14.992), // Rijeka approach
  geo(45.354, 14.357), // Rijeka / Slovenia border
  geo(45.635, 13.881), // Trieste area
  geo(45.843, 13.492), // Gorizia / Udine
  geo(45.49, 12.221), // Venice area
  geo(45.397, 10.983), // Verona
  geo(45.504, 9.585), // Bergamo
  geo(45.464, 9.19), // Milano (end)
];
export const ROUTE_SHKODRA_MILANO: Point[] = catmullRom(stage1Ctrl, 30);

// ── Stage 2A: Milano → Florence → Rome → Bari ─────────────────────────────
const stage2aCtrl: Point[] = [
  CITIES.Milano,
  geo(44.5, 10.5), // Parma / Apennine crossing
  CITIES.Florence,
  geo(43.0, 12.7), // Umbria
  CITIES.Rome,
  geo(41.2, 14.2), // Caserta / Napoli approach
  geo(41.0, 16.2), // Taranto inland
  CITIES.Bari,
];
export const ROUTE_MILANO_BARI: Point[] = catmullRom(stage2aCtrl, 30);

// ── Stage 2B: Milano → Turin → Lyon → Dijon → Paris ──────────────────────
const stage2bCtrl: Point[] = [
  CITIES.Milano,
  CITIES.Turin,
  geo(45.2, 6.6), // Alpine pass (Fréjus area)
  CITIES.Lyon,
  geo(46.5, 4.7), // Mâcon
  CITIES.Dijon,
  geo(48.0, 3.8), // Sens / Fontainebleau approach
  CITIES.Paris,
];
export const ROUTE_MILANO_PARIS: Point[] = catmullRom(stage2bCtrl, 30);
