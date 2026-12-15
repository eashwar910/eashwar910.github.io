/** Radius of the hoop in map units. Map y points down, like the screen. */
export const HOOP = 1000;

const LON0 = 90;
const LAT0 = 12;
const rad = Math.PI / 180;
const s0 = Math.sin(LAT0 * rad);
const c0 = Math.cos(LAT0 * rad);

/** Longitude and latitude to map units: the globe seen from over the Bay of Bengal. */
export function project(lon: number, lat: number): [number, number] {
  const l = (lon - LON0) * rad;
  const p = lat * rad;
  return [HOOP * Math.cos(p) * Math.sin(l), -HOOP * (c0 * Math.sin(p) - s0 * Math.cos(p) * Math.cos(l))];
}

/** Map units back to [lon, lat], for points inside the hoop. */
export function unproject(x: number, y: number): [number, number] {
  const X = x / HOOP;
  const Yy = -y / HOOP;
  const z = Math.sqrt(Math.max(0, 1 - X * X - Yy * Yy));
  return [
    LON0 + Math.atan2(X, z * c0 - Yy * s0) / rad,
    Math.asin(Math.min(1, Math.max(-1, Yy * c0 + z * s0))) / rad,
  ];
}
