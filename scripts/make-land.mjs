// Regenerates src/cloth/land.json: the coastlines inside the hoop, from Natural Earth (public domain).
// Run it only if the map centre changes:  npm i --no-save world-atlas topojson-client && node scripts/make-land.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';

const LON0 = 90; // keep in step with src/cloth/project.ts
const LAT0 = 12;
const R = 1000;
const TOLERANCE = 1.6; // map units dropped when simplifying
const MIN_AREA = 14; // smaller islands would be less than one stitch

const rad = Math.PI / 180;
function project([lon, lat]) {
  const l = (lon - LON0) * rad;
  const p = lat * rad;
  const p0 = LAT0 * rad;
  const x = Math.cos(p) * Math.sin(l);
  const y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l);
  const front = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l) > 0;
  const k = front ? R : (R * 1.02) / Math.hypot(x, y); // far side: park the point just past the rim
  return [x * k, -y * k, front];
}

// Douglas-Peucker
function simplify(pts) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let worst = 0;
  let at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len
      ? Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / len
      : Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]);
    if (d > worst) [worst, at] = [d, i];
  }
  if (worst < TOLERANCE) return [a, b];
  return [...simplify(pts.slice(0, at + 1)).slice(0, -1), ...simplify(pts.slice(at))];
}
const area = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0) / 2);

const topo = JSON.parse(readFileSync('node_modules/world-atlas/land-50m.json', 'utf8'));
const polys = feature(topo, topo.objects.land).features.flatMap((f) =>
  f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates,
);
const rings = [];
for (const ring of polys.flat()) {
  const p = ring.map(project);
  if (!p.some((q) => q[2])) continue;
  const half = Math.floor(p.length / 2); // split so a closed ring has two distinct ends
  const s = [...simplify(p.slice(0, half + 1)).slice(0, -1), ...simplify(p.slice(half))].map(([x, y]) => [Math.round(x), Math.round(y)]);
  if (s.length > 3 && area(s) > MIN_AREA) rings.push(s.flat());
}
writeFileSync('src/cloth/land.json', JSON.stringify(rings));
console.log(rings.length, 'rings', rings.flat().length / 2, 'points');
