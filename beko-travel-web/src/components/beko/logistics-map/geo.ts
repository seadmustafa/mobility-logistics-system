// Geographic coordinate → SVG pixel transform (equirectangular)
// Covers all cities: Paris to Shkodër, France to Albania
export const VB_W = 1024;
export const VB_H = 490;

const LON_MIN = -1.5;
const LAT_MAX = 52.0;
const LON_SPAN = 24.0; // -1.5° to 22.5°
const LAT_SPAN = 15.0; // 37.0° to 52.0°

export function geo(lat: number, lon: number): { x: number; y: number } {
  return {
    x: ((lon - LON_MIN) / LON_SPAN) * VB_W,
    y: ((LAT_MAX - lat) / LAT_SPAN) * VB_H,
  };
}

// Placement of map.svg within the visualization canvas.
// The GPX/SVG file covers exactly lon 9.189921–19.515785, lat 42.067985–45.897062.
const mapNW = geo(45.897062, 9.189921);
const mapSE = geo(42.067985, 19.515785);
export const MAP_SVG_RECT = {
  x: mapNW.x,
  y: mapNW.y,
  width: mapSE.x - mapNW.x,
  height: mapSE.y - mapNW.y,
};
