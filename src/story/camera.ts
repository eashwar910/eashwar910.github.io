import { project } from '../cloth/project';
import type { View } from '../cloth/renderer';
import { PATCH_H, PATCH_W, scenes } from '../cloth/scenes';
import { along, length, type Path, type Pt } from '../cloth/stitch';

/** Scroll distance per chapter, in screen heights. */
export const PACE = 1.35;
/** Part of each chapter's scroll, on both sides, where the camera rests. */
const REST = 0.2;
/** Extra rest at the last chapter before the page moves on. */
export const TAIL = 0.45;

/** Caption under the patch instead of beside it. Same rule as the story media query in index.css. */
export const isPortrait = (w: number, h: number) => w <= h || (w < 820 && h > 480);

/** The whole hoop, with room for the name: on the left on wide screens, above on tall ones. */
export function orbitView(w: number, h: number): View {
  if (isPortrait(w, h)) {
    // .opening in index.css starts under the hoop: keep the two in step.
    const ppu = Math.min(w * 1.04, h * 0.45) / 2100;
    return { x: 0, y: (0.05 * h) / ppu, ppu };
  }
  const ppu = Math.min(h * 0.93, w * 0.6) / 2180;
  return { x: -(0.68 * w - w / 2) / ppu, y: -(0.52 * h - h / 2) / ppu, ppu };
}

/** Looking at story patch i, with the caption label beside it (wide) or under it (tall). */
export function patchView(i: number, w: number, h: number): View {
  const [x, y] = project(...scenes[i].at);
  if (isPortrait(w, h)) {
    const ppu = Math.min((w * 0.93) / PATCH_W, (h * 0.42) / PATCH_H);
    return { x, y: y + (h / 2 - 76 - (PATCH_H * ppu) / 2) / ppu, ppu };
  }
  const ppu = Math.min((w * 0.56) / PATCH_W, (h * 0.8) / PATCH_H);
  return { x: x - (0.965 * w - (PATCH_W * ppu) / 2 - w / 2) / ppu, y, ppu };
}

export const viewOf = (chapter: number, w: number, h: number) =>
  chapter === 0 ? orbitView(w, h) : patchView(chapter - 1, w, h);

/** Smooth and efficient zooming and panning (van Wijk and Nuij 2003): pull back, cross, come down again. */
export function fly(a: View, b: View, t: number, rho = 1.25): View {
  const w0 = 1 / a.ppu;
  const w1 = 1 / b.ppu;
  // The formula wants distances in view widths, so measure the pan against a nominal 1000 px window.
  const dx = (b.x - a.x) / 1000;
  const dy = (b.y - a.y) / 1000;
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return { x: a.x, y: a.y, ppu: a.ppu * Math.pow(b.ppu / a.ppu, t) };
  const r2 = rho * rho;
  const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d * d) / (2 * w0 * r2 * d);
  const b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d * d) / (2 * w1 * r2 * d);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const s = t * (r1 - r0) + r0;
  const u = (w0 / (r2 * d)) * (Math.cosh(r0) * Math.tanh(s) - Math.sinh(r0));
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, ppu: Math.cosh(s) / (w0 * Math.cosh(r0)) };
}

/** Splits a story position (2.4 = 40% of the way from chapter 2 to 3) into a chapter and how far the flight has got. */
export function leg(c: number, last = scenes.length): { from: number; t: number } {
  const from = Math.min(Math.max(Math.floor(c), 0), last - 1);
  const t = Math.min(Math.max((c - from - REST) / (1 - REST * 2), 0), 1);
  return { from, t: t * t * (3 - 2 * t) };
}

export function cameraAt(c: number, w: number, h: number): View {
  const { from, t } = leg(c);
  return fly(viewOf(from, w, h), viewOf(from + 1, w, h), t);
}

/** How much of chapter i's patch is sewn at story position c: starts on approach, done by the time the scroll reaches the chapter itself. */
export const sewnAt = (i: number, c: number) => Math.min(Math.max((c - i + 0.5) / 0.48, 0), 1);

/** The thread between patches: out of one edge, into the next, with a little slack. */
export const route: Path[] = scenes.map((s, i) => {
  const to = project(...s.at);
  const from: Pt = i ? project(...scenes[i - 1].at) : [-1030, -120];
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const bow = (i % 2 ? -1 : 1) * Math.min(d * 0.16, 60);
  const mid: Pt = [
    (from[0] + to[0]) / 2 - ((to[1] - from[1]) / d) * bow,
    (from[1] + to[1]) / 2 + ((to[0] - from[0]) / d) * bow,
  ];
  const curve: Path = Array.from({ length: 81 }, (_, k) => {
    const t = k / 80;
    return [0, 1].map((a) => (1 - t) ** 2 * from[a] + 2 * t * (1 - t) * mid[a] + t * t * to[a]) as Pt;
  });
  // Trim what runs under the two patches.
  const clear = ([x, y]: Pt, [cx, cy]: Pt) =>
    Math.abs(x - cx) > PATCH_W / 2 + 1 || Math.abs(y - cy) > PATCH_H / 2 + 1;
  return curve.filter((p) => clear(p, to) && (i === 0 || clear(p, from)));
});

/** Needle position and heading (radians) on leg i. */
export function needleAt(i: number, t: number): { p: Pt; angle: number } {
  const path = route[i];
  const total = length(path);
  const p = along(path, t * total);
  const q = along(path, Math.max(t * total - 2, 0));
  const r = along(path, Math.min(t * total + 2, total));
  return { p, angle: Math.atan2(r[1] - q[1], r[0] - q[0]) };
}
