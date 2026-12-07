export interface Point {
  x: number;
  y: number;
}

export interface BusState {
  id: string;
  position: Point;
  heading: number;
  opacity: number;
  glowIntensity: number;
  routeColor: string;
  progress: number;
  pathIndex: number;
  active: boolean;
}

export type AnimationStage = "stage1" | "pause" | "stage2" | "complete";
