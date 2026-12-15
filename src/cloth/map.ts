import land from './land.json';
import { HOOP, project, unproject } from './project';
import { along, length, Sampler, type Path, type Pt } from './stitch';
import { Y, type Yarn } from './yarn';

const N = 1400; // mask size in pixels
const K = N / (HOOP * 2.06);
const CELL = 30; // field size in map units
const CHENNAI = project(80.27, 13.08);

const rings: Path[] = land.map((r) =>
  Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]] as Pt),
);

/** 1 where there is land. */
function landMask() {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.setTransform(K, 0, 0, K, N / 2, N / 2);
  const p = new Path2D();
  for (const r of rings) {
    p.moveTo(...r[0]);
    for (const q of r.slice(1)) p.lineTo(...q);
    p.closePath();
  }
  g.fill(p, 'evenodd');
  const px = g.getImageData(0, 0, N, N).data;
  return (x: number, y: number) =>
    x * x + y * y < (HOOP - 5) ** 2 &&
    px[(Math.round(y * K + N / 2) * N + Math.round(x * K + N / 2)) * 4 + 3] > 127;
}

const DRY = [Y.turmeric, Y.ochre, Y.straw, Y.coral, Y.turmeric, Y.petal, Y.straw];
const WET = [Y.paddy, Y.leaf, Y.forest, Y.paddy, Y.shoot, Y.leaf, Y.turmeric];
const RAIN = [Y.forest, Y.paddy, Y.paddy, Y.leaf, Y.forest, Y.shoot];
const HIGH = [Y.rice, Y.mist, Y.husk, Y.rice, Y.petal];
const COLD = [Y.husk, Y.mist, Y.leaf, Y.paddy, Y.rice, Y.shoot];
const RED = [Y.coral, Y.madder, Y.ochre, Y.coral, Y.turmeric, Y.straw];

/** What a field looks like from up there: roughly the climate of the place. */
function palette(lon: number, lat: number): Yarn[] {
  if (lat > 48) return COLD;
  if (lon > 112 && lat < -16) return RED;
  if (lon > 76 && lon < 102 && lat > 29 && lat < 37) return HIGH;
  if (lon < 74.5 && lat > 8) return DRY;
  if (lon < 104 && lat > 37) return DRY;
  if (lon < 104 && lat < 9 && lon > 94) return RAIN;
  if (lat < 9 && lon > 94) return RAIN;
  return WET;
}

const RIVERS: [number, number][][] = [
  [
    [78.2, 30.2],
    [78.1, 28],
    [80.3, 26.4],
    [83, 25.3],
    [86, 25.3],
    [88, 24.6],
    [90.3, 23.2],
  ], // Ganga
  [
    [82.2, 30.4],
    [86, 29.3],
    [91, 29.3],
    [95, 29.6],
    [95.3, 28],
    [92, 26.3],
    [89.8, 25.4],
    [89.8, 23.8],
  ], // Brahmaputra
  [
    [80.8, 31.8],
    [75.5, 35],
    [72.5, 34.5],
    [71.5, 32],
    [70.5, 29],
    [68.4, 26.5],
    [68, 24.3],
  ], // Indus
  [
    [73.8, 19.9],
    [77, 19],
    [80, 18.6],
    [81.7, 16.9],
  ], // Godavari
  [
    [75.6, 12.3],
    [77.6, 11.5],
    [79, 10.9],
    [79.8, 11.1],
  ], // Kaveri
  [
    [97.5, 27],
    [96.2, 24],
    [95, 20.6],
    [95.2, 17.2],
  ], // Irrawaddy
  [
    [99, 27],
    [100.5, 21],
    [102.5, 18],
    [105, 16],
    [106, 12.5],
    [106.2, 10],
  ], // Mekong
  [
    [100, 27],
    [104, 28.5],
    [108, 30],
    [112, 30],
    [117, 31],
    [120.5, 32],
  ], // Yangtze
];

/** The whole map: fields sewn outwards from Chennai, rivers, then lines of quilting that echo the coast. */
export function sewMap(): Sampler {
  const s = new Sampler(1.7, 11);
  const inside = landMask();
  const size = Math.ceil((HOOP * 2) / CELL) + 2;
  const half = size / 2;
  const sites = Array.from({ length: size * size }, (_, i): Pt => [
    ((i % size) - half + 0.15 + s.rnd() * 0.7) * CELL,
    (Math.floor(i / size) - half + 0.15 + s.rnd() * 0.7) * CELL,
  ]);
  const owner = (x: number, y: number) => {
    const cx = Math.floor(x / CELL + half);
    const cy = Math.floor(y / CELL + half);
    let best = Infinity;
    let at = -1;
    for (let j = Math.max(cy - 1, 0); j <= Math.min(cy + 1, size - 1); j++)
      for (let i = Math.max(cx - 1, 0); i <= Math.min(cx + 1, size - 1); i++) {
        const p = sites[j * size + i];
        const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
        if (d < best) [best, at] = [d, j * size + i];
      }
    return at;
  };

  const order = sites
    .map((p, i) => ({ p, i, d: Math.hypot(p[0] - CHENNAI[0], p[1] - CHENNAI[1]) }))
    .filter(({ p }) => Math.hypot(...p) < HOOP + CELL)
    .sort((a, b) => a.d - b.d);
  for (const { p, i } of order) {
    const [lon, lat] = unproject(...p);
    const yarns = palette(lon + (s.rnd() - 0.5) * 13, lat + (s.rnd() - 0.5) * 9); // blurred, so climates have no hard seams
    const colour = yarns[Math.floor(s.rnd() * yarns.length)];
    const angle = Math.floor(s.rnd() * 6) * (Math.PI / 6) + (s.rnd() - 0.5) * 0.2;
    const reach = CELL * 1.25;
    s.fillWhere(
      (x, y) => inside(x, y) && owner(x, y) === i,
      [p[0] - reach, p[1] - reach, p[0] + reach, p[1] + reach],
      colour,
      { angle, len: 7.5, step: 1 },
    );
  }
  for (const r of RIVERS) s.run(smooth(r.map((q) => project(...q))), Y.sky, { len: 5, gap: 0, width: 2.2 });

  // Echo quilting: running stitches that follow the shore at growing distances.
  for (const off of [11, 24, 40])
    for (const r of rings) {
      const total = length(r);
      if (total < 70) continue;
      for (let d = 0; d < total; d += 11) {
        const ends = [d, d + 6.5].map((at): Pt | null => {
          const a = along(r, at);
          const b = along(r, at + 2);
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (!l || Math.hypot(...a) > HOOP - off) return null;
          const n: Pt = [(-(b[1] - a[1]) / l) * off, ((b[0] - a[0]) / l) * off];
          const out = [1, -1].map((k): Pt => [a[0] + n[0] * k, a[1] + n[1] * k]).find((q) => !inside(...q));
          if (!out) return null;
          // Too close to another stretch of shore: the line breaks off, as it does in a real quilt.
          for (let t = 0; t < 8; t++) {
            const e = (t * Math.PI) / 4;
            if (inside(out[0] + Math.cos(e) * off * 0.82, out[1] + Math.sin(e) * off * 0.82)) return null;
          }
          return out;
        });
        const [a, b] = ends;
        if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 12)
          s.stitch(a, b, off < 20 ? Y.mist : Y.sky, 1.5);
      }
    }
  return s;
}

/** Catmull-Rom through the points. */
export function smooth(p: Path, steps = 10): Path {
  const at = (i: number) => p[Math.min(Math.max(i, 0), p.length - 1)];
  const out: Path = [];
  for (let i = 0; i < p.length - 1; i++)
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push(
        [0, 1].map((c) => {
          const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]];
          return (
            0.5 *
            (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t)
          );
        }) as Pt,
      );
    }
  return [...out, p[p.length - 1]];
}
