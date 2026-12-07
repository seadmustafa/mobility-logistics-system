import { geo } from "./geo";
import type { Point } from "./types";

function ll(pairs: [number, number][]): Point[] {
  return pairs.map(([lat, lon]) => geo(lat, lon));
}

// ── France ─────────────────────────────────────────────────────────────────
// Clockwise from Calais, covering the full hexagonal outline.
export const FRANCE = ll([
  [51.09, 2.54], // Calais / Belgian border
  [50.15, 5.89], // Ardennes / Belgian border east
  [49.47, 7.85], // Saar / German border
  [47.59, 7.58], // Basel / Rhine
  [46.37, 6.12], // Geneva area
  [45.93, 6.89], // Mont Blanc / Italian Alps border
  [43.78, 7.38], // Monaco / Riviera
  [43.47, 5.07], // Marseille
  [43.43, 3.08], // Montpellier coast
  [42.52, 3.12], // Pyrenees – Mediterranean
  [42.47, -1.75], // Pyrenees – Atlantic
  [43.36, -1.82], // Basque coast
  [44.4, -1.32], // Côte d'Argent
  [45.57, -1.03], // Arcachon
  [46.51, -1.78], // Vendée
  [47.33, -2.45], // Loire estuary
  [47.74, -2.73], // Lorient
  [48.39, -4.78], // Brest tip
  [49.46, -0.44], // Cherbourg / Normandy
  [50.2, 1.56], // Dieppe / Normandy east
  [51.09, 2.54], // back to Calais
]);

// ── Italy – full boot shape ─────────────────────────────────────────────────
// Clockwise: Alpine border → NE (Trieste) → down Adriatic → heel → toe → up Tyrrhenian
export const ITALY = ll([
  [43.78, 7.38], // Monaco / French Riviera border
  [44.42, 8.89], // Genova
  [44.1, 9.62], // La Spezia
  [43.55, 10.3], // Livorno
  [42.75, 10.95], // Piombino
  [42.09, 11.8], // Civitavecchia
  [41.48, 12.66], // Anzio / Rome coast
  [40.62, 14.36], // Napoli
  [40.35, 14.99], // Agropoli / Salerno south
  [39.44, 15.91], // Scalea (N Calabria, Tyrrhenian)
  [38.1, 15.65], // Reggio Calabria (Strait of Messina)
  [37.92, 16.07], // Capo Spartivento – southern tip of boot
  [38.91, 17.14], // Crotone (Ionian coast)
  [40.15, 18.49], // Otranto (heel tip – easternmost point)
  [40.63, 17.94], // Brindisi
  [41.12, 16.87], // Bari
  [41.92, 15.56], // Foggia
  [42.46, 14.21], // Pescara
  [43.62, 13.51], // Ancona
  [44.52, 12.28], // Rimini
  [44.77, 12.39], // Po Delta
  [45.44, 12.33], // Venice / Chioggia
  [45.65, 13.78], // Trieste
  [46.52, 13.8], // Austrian-Slovenian border (NE corner)
  [46.65, 10.07], // Swiss-Austrian Alps
  [46.52, 7.0], // Swiss / Western Alps
  [45.93, 6.89], // Mont Blanc / France border
  [43.78, 7.38], // Monaco – close polygon
]);

// ── Sicily ──────────────────────────────────────────────────────────────────
export const SICILY = ll([
  [38.3, 15.7], // Messina (NE)
  [38.19, 13.39], // Palermo (NW)
  [37.5, 12.43], // Marsala (W tip)
  [37.05, 15.29], // Syracuse (SE)
  [37.52, 15.07], // Catania area
  [38.3, 15.7], // back to Messina
]);

// ── Western Balkans: Croatia, Bosnia, Montenegro, Albania, Serbia, Slovenia ─
// One large polygon for the whole western Balkans land mass,
// traced clockwise from the Italy border at Trieste.
export const BALKANS = ll([
  [45.65, 13.78], // Trieste / Italy-Slovenia border
  [46.52, 13.8], // Austria-Slovenia-Italy tripoint
  [46.88, 16.05], // Austria-Hungary-Slovenia
  [46.37, 16.4], // Croatia-Hungary border
  [45.87, 16.1], // Zagreb area
  [45.55, 17.2], // Slavonia (Croatia E)
  [45.23, 18.92], // Serbia W border / Sava river
  [44.77, 19.63], // Serbia central W
  [43.97, 20.51], // Serbia central
  [43.0, 22.0], // Serbia / Bulgaria border
  [42.23, 22.48], // North Macedonia / Bulgaria
  [41.75, 22.73], // North Macedonia SE
  [41.12, 20.8], // Albania / N Macedonia border
  [40.05, 20.5], // S Albania
  [39.88, 19.99], // Albania-Greece border
  [40.45, 19.49], // Vlorë (Albania W coast)
  [41.78, 19.45], // Lezhë (Albania coast)
  [42.07, 19.51], // Shkodër
  [42.09, 19.11], // Bar (Montenegro coast)
  [42.43, 18.67], // Kotor (Montenegro)
  [42.65, 18.08], // Dubrovnik (Croatia)
  [43.03, 17.43], // Ploče / Neum (Bosnia coast strip)
  [43.51, 16.44], // Split (Croatia)
  [44.13, 15.24], // Zadar (Croatia)
  [44.88, 14.36], // Senj (Croatia)
  [45.33, 14.44], // Rijeka (Croatia)
  [45.65, 13.78], // Trieste – close polygon
]);

// ── Austria + Switzerland (Alpine block north of Italy) ────────────────────
export const ALPINE_BLOCK = ll([
  [47.59, 7.58], // Basel (W)
  [47.8, 8.2], // Konstanz / Lake Constance
  [47.5, 10.5], // Munich area / Inn valley
  [47.5, 13.5], // Salzburg area
  [46.88, 16.05], // Styria / Slovenia border
  [46.52, 13.8], // Villach / Italy-Austria-Slovenia
  [46.65, 10.07], // Innsbruck area
  [46.52, 7.0], // Swiss Alps W
  [46.37, 6.12], // Geneva area
  [47.59, 7.58], // back to Basel
]);

// ── Iberian Peninsula ────────────────────────────────────────────────────────
export const IBERIA = ll([
  [43.47, -1.75], // Pyrenees / France border Atlantic
  [42.52, 3.12], // Pyrenees / France border Mediterranean
  [41.5, 2.2], // Barcelona area
  [37.39, -1.85], // Murcia coast
  [36.0, -5.6], // Gibraltar
  [37.0, -8.9], // Algarve (SW tip)
  [41.0, -8.7], // Porto (NW)
  [43.5, -8.4], // Galicia tip (NW)
  [43.77, -7.5], // Cantabrian coast
  [43.47, -1.75], // back
]);

// ── Germany + Benelux strip (partial, visible at top) ────────────────────
export const GERMANY_STRIP = ll([
  [51.09, 2.54], // Belgian coast
  [50.15, 5.89], // Ardennes
  [49.47, 7.85], // Saar
  [47.59, 7.58], // Basel
  [47.8, 8.2], // Lake Constance
  [47.5, 10.5], // S Bavaria
  [47.5, 13.5], // Salzburg border
  [48.0, 17.0], // Vienna area border
  [51.5, 17.0], // N Germany / Poland border
  [51.5, 2.5], // N Germany / Netherlands
  [51.09, 2.54], // close
]);

// ── Greece (partial, southern Balkans context) ────────────────────────────
export const GREECE = ll([
  [39.88, 19.99], // Albania-Greece border NW
  [41.12, 22.8], // N Greece
  [40.93, 24.01], // N Aegean coast
  [37.94, 23.73], // Athens
  [36.7, 22.1], // Peloponnese S tip
  [36.9, 21.7], // Peloponnese W
  [37.4, 20.9], // Lefkada area
  [38.5, 20.7], // Preveza
  [39.88, 19.99], // back
]);

// ── North Africa strip (context at southern edge) ────────────────────────
export const NORTH_AFRICA = ll([
  [37.5, -1.9], // Algeria W coast
  [36.8, 3.1], // Algiers
  [37.2, 8.8], // Tunisia N
  [37.5, 10.6], // Tunis
  [37.07, 11.0], // Cap Bon
  [38.15, 14.3], // Sicily Channel
  [36.8, 22.5], // Libya (E edge of canvas)
  [37.0, 22.5],
  [37.0, -1.9],
]);
