import { mulberry32 } from '../lab/rng';
import type { Yarn } from './yarn';

export type Pt = [number, number];
/** One closed or open outline. Several together make a shape with holes (even-odd). */
export type Path = Pt[];
/** A flat colour, or one picked per stitch (thread painting). */
export type Colour = Yarn | ((x: number, y: number) => Yarn);

/** Floats per stitch: x0, y0, x1, y1, half width, colour bits. */
export const STRIDE = 6;

const add = (a: Pt, b: Pt, k = 1): Pt => [a[0] + b[0] * k, a[1] + b[1] * k];
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Collects stitches in sewing order. Later stitches lie on top, and drawing the first n shows the work n stitches in. */
export class Sampler {
  private out: number[] = [];
  readonly rnd: () => number;
  /** Thread width used when a call gives none. */
  width: number;
  /** Where (0, 0) of the drawing sits on the map. */
  origin: Pt = [0, 0];

  constructor(width: number, seed = 7) {
    this.width = width;
    this.rnd = mulberry32(seed);
  }

  get count() {
    return this.out.length / STRIDE;
  }

  stitch(a: Pt, b: Pt, colour: Colour, width = this.width) {
    const c = typeof colour === 'function' ? colour((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) : colour;
    const [x, y] = this.origin;
    this.out.push(a[0] + x, a[1] + y, b[0] + x, b[1] + y, width / 2, c);
  }

  /** Packed for the GPU: the sixth float carries r, g, b and a per-stitch random byte. */
  pack(): Float32Array {
    const f = new Float32Array(this.out);
    const u = new Uint32Array(f.buffer);
    for (let i = 5; i < f.length; i += STRIDE) {
      const c = this.out[i];
      u[i] = ((Math.floor(this.rnd() * 256) << 24) | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)) >>> 0;
    }
    return f;
  }

  /** Lay one straight run of thread from a to b, broken into stitches with the brick offset real fills use. */
  private row(a: Pt, b: Pt, n: number, len: number, colour: Colour, width: number) {
    const total = dist(a, b);
    if (total < width * 0.4) return;
    let at = -len * ((n * 0.382) % 1);
    while (at < total) {
      const from = Math.max(at, 0);
      const to = Math.min(at + len * (0.86 + this.rnd() * 0.28), total);
      at = to;
      if (to - from > width * 0.3)
        this.stitch(lerp(a, b, from / total), lerp(a, b, to / total), colour, width);
    }
  }

  /** Fill a shape with parallel rows. `len: Infinity` gives satin: every thread crosses the whole shape. */
  fill(
    shape: Path[],
    colour: Colour,
    {
      angle = 0,
      len = 2.6,
      width = this.width,
      gap = 0.86,
    }: { angle?: number; len?: number; width?: number; gap?: number } = {},
  ) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const turn = ([x, y]: Pt): Pt => [x * c + y * s, y * c - x * s];
    const back = ([x, y]: Pt): Pt => [x * c - y * s, x * s + y * c];
    const rot = shape.map((p) => p.map(turn));
    const ys = rot.flat().map((p) => p[1]);
    const step = width * gap;
    let n = Math.ceil(Math.min(...ys) / step);
    for (const end = Math.max(...ys); n * step < end; n++) {
      const y = n * step;
      const xs = crossings(rot, y);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = back([xs[i], y]);
        const b = back([xs[i + 1], y]);
        if (len === Infinity) this.stitch(a, b, colour, width);
        else this.row(a, b, Math.abs(n), len, colour, width);
      }
    }
  }

  /** Fill wherever `inside` says yes, sampling along each row. For shapes that only exist as a mask. */
  fillWhere(
    inside: (x: number, y: number) => boolean,
    [x0, y0, x1, y1]: [number, number, number, number],
    colour: Colour,
    {
      angle = 0,
      len = 2.6,
      width = this.width,
      gap = 0.86,
      step = width / 2,
    }: { angle?: number; len?: number; width?: number; gap?: number; step?: number } = {},
  ) {
    const u: Pt = [Math.cos(angle), Math.sin(angle)];
    const v: Pt = [-u[1], u[0]];
    const mid: Pt = [(x0 + x1) / 2, (y0 + y1) / 2];
    const r = Math.hypot(x1 - x0, y1 - y0) / 2;
    const rows = Math.ceil(r / (width * gap));
    for (let n = -rows; n <= rows; n++) {
      const origin = add(mid, v, n * width * gap);
      let start: Pt | null = null;
      for (let t = -r; t <= r + step; t += step) {
        const p = add(origin, u, t);
        const on = t <= r && p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && inside(p[0], p[1]);
        if (on && !start) start = p;
        else if (!on && start) {
          const end = add(p, u, -step);
          if (len === Infinity) {
            if (dist(start, end) > width * 0.2) this.stitch(start, end, colour, width);
          } else this.row(start, end, n + rows, len, colour, width);
          start = null;
        }
      }
    }
  }

  /** Running stitch along a line; `gap: 0` makes it a solid back stitch. */
  run(
    path: Path,
    colour: Colour,
    { len = 2, gap = 1.1, width = this.width }: { len?: number; gap?: number; width?: number } = {},
  ) {
    const total = length(path);
    const n = Math.max(1, Math.round((total + gap) / (len + gap)));
    const unit = (total + gap) / n;
    for (let i = 0; i < n; i++)
      this.stitch(along(path, i * unit), along(path, i * unit + unit - gap), colour, width);
  }

  /** Satin column: threads laid across a line, leaning by `slant`. Width can change along the way. */
  satin(
    path: Path,
    thick: number | ((t: number) => number),
    colour: Colour,
    { width = this.width, slant = 0.5, gap = 0.86 } = {},
  ) {
    const total = length(path);
    const n = Math.max(2, Math.round(total / (width * gap)));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = along(path, t * total);
      const q = along(path, Math.min(t * total + 0.05, total));
      const o = along(path, Math.max(t * total - 0.05, 0));
      const d = Math.atan2(q[1] - o[1], q[0] - o[0]) + Math.PI / 2 - slant;
      const half = (typeof thick === 'function' ? thick(t) : thick) / 2;
      if (half < width * 0.2) continue;
      const u: Pt = [Math.cos(d), Math.sin(d)];
      this.stitch(add(p, u, -half), add(p, u, half), colour, width);
    }
  }

  /** Fishbone leaf growing from (x, y) towards `angle`. */
  leaf(
    x: number,
    y: number,
    len: number,
    thick: number,
    angle: number,
    colour: Colour,
    shade: Colour = colour,
    width = this.width,
  ) {
    const u: Pt = [Math.cos(angle), Math.sin(angle)];
    const n: Pt = [-u[1], u[0]];
    const rows = Math.max(3, Math.round(len / (width * 0.8)));
    for (let i = 0; i < rows; i++) {
      const t = i / rows;
      const half = (thick / 2) * Math.sin(Math.PI * Math.pow(t, 0.75)) * 0.98 + 0.02;
      const base = add([x, y], u, t * len * 0.94);
      const tip = add([x, y], u, Math.min(t * len + half * 0.8, len));
      this.stitch(base, add(tip, n, half), colour, width);
      this.stitch(base, add(tip, n, -half), shade, width);
    }
  }

  /** French knot. */
  knot(x: number, y: number, r: number, colour: Colour) {
    const a = this.rnd() * 3;
    for (let i = 0; i < 3; i++) {
      const d: Pt = [Math.cos(a + i * 1.05) * r * 0.45, Math.sin(a + i * 1.05) * r * 0.45];
      this.stitch([x - d[0], y - d[1]], [x + d[0], y + d[1]], colour, r * 1.15);
    }
  }

  /** One cross stitch in a cell of size s. */
  cross(x: number, y: number, s: number, colour: Colour, width = s * 0.34) {
    const h = s * 0.36;
    this.stitch([x - h, y + h], [x + h, y - h], colour, width);
    this.stitch([x - h, y - h], [x + h, y + h], colour, width);
  }
}

function crossings(shape: Path[], y: number): number[] {
  const xs: number[] = [];
  for (const p of shape)
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, ay] = p[j];
      const [bx, by] = p[i];
      if (ay <= y !== by <= y) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
  return xs.sort((a, b) => a - b);
}

export const length = (p: Path) => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);

/** The point `d` units along a line. */
export function along(p: Path, d: number): Pt {
  for (let i = 1; i < p.length; i++) {
    const l = dist(p[i - 1], p[i]);
    if (d <= l && l > 0) return lerp(p[i - 1], p[i], Math.max(d, 0) / l);
    d -= l;
  }
  return p[p.length - 1];
}

// ---------- shapes ----------

export const rect = (x: number, y: number, w: number, h: number): Path => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

export const ellipse = (cx: number, cy: number, rx: number, ry = rx, from = 0, to = Math.PI * 2): Path => {
  const n = Math.max(8, Math.ceil((to - from) * 9));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
};

export const close = (p: Path): Path => [...p, p[0]];

/** Flattens an SVG path made of absolute M, L, C, Q and Z commands. */
export function svg(d: string): Path[] {
  const paths: Path[] = [];
  let cur: Path = [];
  for (const [, cmd, args] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const n = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (cmd === 'Z') {
      cur.push(cur[0]);
      continue;
    }
    if (cmd === 'M') paths.push((cur = []));
    const size = { M: 2, L: 2, Q: 4, C: 6 }[cmd]!;
    for (let i = 0; i + size <= n.length; i += size) {
      const p = [cur[cur.length - 1] ?? [0, 0]] as Pt[];
      for (let j = 0; j < size; j += 2) p.push([n[i + j], n[i + j + 1]]);
      if (size === 2) cur.push(p[1]);
      else for (let k = 1; k <= 14; k++) cur.push(bezier(p, k / 14));
    }
  }
  return paths;
}
const bezier = (p: Pt[], t: number): Pt =>
  p.length === 1
    ? p[0]
    : bezier(
        p.slice(1).map((q, i) => lerp(p[i], q, t)),
        t,
      );

/** Move, scale and turn a shape drawn around its own origin. */
export const place = (shape: Path[], x: number, y: number, scale = 1, turn = 0): Path[] => {
  const c = Math.cos(turn) * scale;
  const s = Math.sin(turn) * scale;
  return shape.map((p) => p.map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]));
};
