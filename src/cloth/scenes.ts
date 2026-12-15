import { madras, plain, type Sett } from './plaid';
import { smooth } from './map';
import {
  along,
  close,
  ellipse,
  length,
  place,
  rect,
  Sampler,
  svg,
  type Colour,
  type Path,
  type Pt,
} from './stitch';
import { Y, type Yarn } from './yarn';

/** Size of a story patch in map units. */
export const PATCH_W = 60;
export const PATCH_H = 48;

export interface Scene {
  /** Same id as the chapter in content/story.ts. */
  id: string;
  /** Where the patch is sewn on the map. Chosen so the patches sit in the right country without covering each other. */
  at: [lon: number, lat: number];
  cloth: Sett;
  hem: Yarn;
  /** Draws the picture around (0, 0). */
  sew(s: Sampler): void;
}

/** Thread painting: shades from light to dark away from (x, y), with ragged edges between the bands. */
export const shade =
  (s: Sampler, yarns: Yarn[], x: number, y: number, r: number): Colour =>
  (px, py) =>
    yarns[
      Math.min(
        yarns.length - 1,
        Math.max(0, Math.floor((Math.hypot(px - x, py - y) / r) * yarns.length + (s.rnd() - 0.5) * 0.9)),
      )
    ];

export const pick =
  (s: Sampler, yarns: Yarn[]): Colour =>
  () =>
    yarns[Math.floor(s.rnd() * yarns.length)];

/** Blanket stitch around the edge, holding the patch to the map. */
export function hem(s: Sampler, w: number, h: number, colour: Yarn) {
  const edge = close(rect(-w / 2, -h / 2, w, h));
  const total = length(edge);
  const n = Math.round(total / 1.7);
  for (let i = 0; i < n; i++) {
    const p = along(edge, (i / n) * total);
    const d: Pt = Math.abs(p[0]) >= w / 2 - 0.01 ? [-Math.sign(p[0]), 0] : [0, -Math.sign(p[1])];
    s.stitch([p[0] - d[0] * 0.7, p[1] - d[1] * 0.7], [p[0] + d[0] * 1.5, p[1] + d[1] * 1.5], colour, 0.5);
  }
  s.run(close(rect(-w / 2 + 1.6, -h / 2 + 1.6, w - 3.2, h - 3.2)), colour, {
    len: 1.6,
    gap: 0.1,
    width: 0.5,
  });
}

function seedling(s: Sampler, x: number, y: number, h: number, green: Yarn = Y.leaf, dark: Yarn = Y.paddy) {
  s.satin(
    [
      [x, y],
      [x + 0.3, y - h * 0.5],
      [x, y - h],
    ],
    0.9,
    dark,
  );
  s.leaf(x, y - h * 0.45, h * 0.6, h * 0.3, -0.5, green, dark);
  s.leaf(x, y - h * 0.45, h * 0.6, h * 0.3, Math.PI + 0.5, green, dark);
  s.leaf(x, y - h * 0.8, h * 0.6, h * 0.32, -1.1, green, dark);
  s.leaf(x, y - h * 0.8, h * 0.6, h * 0.32, Math.PI + 1.1, green, dark);
}

// The drawings the fruit game uses too (200 x 200 box).
const APPLE =
  'M100 62 C62 40 22 78 36 126 C50 176 86 186 100 173 C114 186 150 176 164 126 C178 78 138 40 100 62 Z';
const ORANGE =
  'M100 38 C150 38 176 76 176 114 C176 156 142 184 100 184 C58 184 24 156 24 114 C24 76 50 38 100 38 Z';
const BANANA =
  'M34 146 C46 78 108 38 172 46 C176 52 172 58 164 62 C122 76 98 108 92 144 C86 170 50 176 34 146 Z';

function fruit(
  s: Sampler,
  kind: 'apple' | 'orange' | 'banana',
  cx: number,
  cy: number,
  size: number,
  rotten = false,
) {
  const k = size / 200;
  const put = (d: string) => place(place(svg(d), -100, -110), cx, cy, k);
  const yarns = {
    apple: [Y.petal, Y.coral, Y.madder, Y.madder, Y.wine],
    orange: [Y.straw, Y.turmeric, Y.ochre, Y.ochre, Y.coral],
    banana: [Y.rice, Y.straw, Y.straw, Y.turmeric, Y.ochre],
  }[kind];
  const gone = [Y.ochre, Y.soil, Y.wine, Y.bark, Y.bark];
  s.fill(
    put({ apple: APPLE, orange: ORANGE, banana: BANANA }[kind]),
    shade(s, rotten ? gone : yarns, cx - size * 0.16, cy - size * 0.16, size * 0.56),
    {
      angle: { apple: 1.25, orange: 0.5, banana: -0.75 }[kind],
      len: 1.9,
    },
  );
  if (kind !== 'banana') {
    s.satin(
      [
        [cx, cy - size * 0.24],
        [cx + size * 0.05, cy - size * 0.38],
      ],
      0.8,
      Y.bark,
    );
    s.leaf(
      cx + size * 0.03,
      cy - size * 0.33,
      size * 0.26,
      size * 0.13,
      -0.5,
      rotten ? Y.soil : Y.leaf,
      rotten ? Y.bark : Y.paddy,
    );
  }
  if (rotten)
    for (const [x, y, r] of [
      [-0.12, 0.1, 1.3],
      [0.13, -0.02, 1],
      [0.05, 0.22, 1.5],
      [-0.2, -0.06, 0.8],
      [0.2, 0.17, 0.9],
    ])
      s.fill([ellipse(cx + x * size, cy + y * size, r)], Y.husk, { angle: 0.8, len: Infinity });
}

/** A soybean with its root, in its own 26 x 36 frame. */
const BEAN = ellipse(0, -9, 7.6, 5.8);
const ROOT: Path = smooth([
  [1, -4],
  [2.6, 1],
  [-0.5, 6],
  [-3, 10.5],
  [-0.8, 15.4],
]);
const rootWidth = (t: number) => 2.6 - t * 1.9;
const onRoot = (x: number, y: number) => {
  for (let i = 0; i < ROOT.length; i++)
    if (Math.hypot(ROOT[i][0] - x, ROOT[i][1] - y) < rootWidth(i / ROOT.length) / 2 + 0.35) return true;
  return false;
};

function tree(s: Sampler, x: number, y: number, h: number, yarns: [Yarn, Yarn]) {
  s.satin(
    [
      [x, y],
      [x, y - h * 0.35],
    ],
    h * 0.09,
    Y.bark,
  );
  const rows = Math.round(h / 0.36);
  for (let i = 0; i < rows; i++) {
    const t = i / rows;
    const tier = 1 - ((t * 3) % 1);
    const half = h * 0.3 * (1 - t * 0.86) * (0.5 + tier * 0.6);
    const top = y - h * 0.2 - t * h * 0.8;
    s.stitch([x, top - half * 0.7], [x - half, top], yarns[0]);
    s.stitch([x, top - half * 0.7], [x + half, top], yarns[1]);
  }
}

function palm(s: Sampler, x: number, y: number, h: number) {
  const trunk = smooth([
    [x, y],
    [x + h * 0.06, y - h * 0.5],
    [x - h * 0.02, y - h],
  ]);
  s.satin(trunk, (t) => 1.5 - t * 0.6, pick(s, [Y.soil, Y.bark]), { slant: 0.2 });
  const top = trunk[trunk.length - 1];
  for (const a of [-2.9, -0.25, -2.35, -0.8, -1.85, -1.3, 2.9, 0.25])
    s.leaf(top[0], top[1], h * 0.52, h * 0.16, a, Y.paddy, Y.forest);
  for (const a of [0, 1, 2]) s.knot(top[0] - 0.7 + a * 0.7, top[1] + 0.7, 0.5, Y.ochre);
}

function person(s: Sampler, x: number, y: number, k: number, shirt: Yarn, hat: Yarn) {
  s.fill(place(svg('M-9 14 C-9 5 -5 2 0 2 C5 2 9 5 9 14 Z'), x, y, k), shirt, { angle: 1.4, len: 2 });
  s.fill([ellipse(x, y - 2.5 * k, 3.3 * k, 3.9 * k)], Y.soil, { angle: 0, len: 1.6 });
  s.fill(
    place(svg('M-7.4 -3 C-4 -6 -2 -9.6 0 -10 C2 -9.6 4 -6 7.4 -3 C3 -4.4 -3 -4.4 -7.4 -3 Z'), x, y, k),
    hat,
    { angle: 0.25, len: 1.8 },
  );
}

/** In story order, one per chapter after "orbit". */
export const scenes: Scene[] = [
  {
    id: 'age-12',
    at: [75.9, 17.6],
    cloth: plain(Y.lotus, Y.petal),
    hem: Y.wine,
    sew(s) {
      // The greenhouse
      const frame = Y.rice;
      s.fill([rect(-25, 9.5, 38, 7)], pick(s, [Y.soil, Y.bark, Y.soil]), { angle: 0.06, len: 2 });
      for (let x = -22.5; x < 12; x += 2.2)
        s.run(
          [
            [x, 8.4],
            [x, -8 - Math.max(0, 9 - Math.abs(x + 6) * 0.6)],
          ],
          Y.mist,
          { len: 1.5, gap: 1.6, width: 0.3 },
        );
      s.run(
        [
          [-22, -11.5],
          [10, -11.5],
        ],
        Y.indigo,
        { gap: 0, len: 2, width: 0.9 },
      );
      for (let x = -19; x < 10; x += 5.6)
        for (let k = 0; k < 4; k++)
          s.stitch([x + k * 0.3, -9.8 + k * 2.2], [x + k * 0.4, -8.9 + k * 2.2], Y.indigo, 0.55);
      [6, 8, 9.5, 8, 6].forEach((h, i) => seedling(s, -19.5 + i * 6.8, 9.8, h));
      for (const [x, y] of [
        [-7, 3],
        [-5, 5],
        [-7.6, 6.4],
        [1.6, 4.4],
        [-12.7, 4.8],
      ])
        s.knot(x, y, 0.95, Y.madder);
      s.satin(
        [
          [-25, 10],
          [-25, -7],
          [-6, -19],
          [13, -7],
          [13, 10],
        ],
        1.5,
        frame,
        { slant: 0.2 },
      );
      s.satin(
        [
          [-25, -7],
          [13, -7],
        ],
        1,
        frame,
        { slant: 0.2 },
      );
      // The grow light
      s.run(
        [
          [-6, -18],
          [-6, -14.6],
        ],
        Y.ink,
        { gap: 0, width: 0.5 },
      );
      s.fill(svg('M-10.5 -12.5 C-10 -15 -2 -15 -1.5 -12.5 Z'), Y.turmeric, { angle: 1.57, len: Infinity });
      // The board and its wires
      s.run(
        smooth([
          [17.4, 14],
          [15, 18],
          [2, 19.2],
          [-12, 18.6],
          [-12.6, 13],
        ]),
        Y.madder,
        { gap: 0, len: 1.6 },
      );
      s.run(
        smooth([
          [17.4, 16],
          [15.6, 20],
          [-2, 20.8],
          [-19, 20],
          [-19.4, 13],
        ]),
        Y.ink,
        { gap: 0, len: 1.6 },
      );
      s.run(
        smooth([
          [20, 11.6],
          [19.6, -2],
          [16, -17],
          [4, -20.6],
          [-6, -19.6],
        ]),
        Y.turmeric,
        { gap: 0, len: 1.6 },
      );
      s.fill([rect(17, 11.4, 10, 7.6)], Y.paddy, { angle: 0, len: 2 });
      s.fill([rect(20.6, 14.2, 3.6, 2.2)], Y.ink, { angle: 1.57, len: Infinity });
      for (let i = 0; i < 7; i++) {
        s.knot(18.2 + i * 1.25, 12.2, 0.42, Y.turmeric);
        s.knot(18.2 + i * 1.25, 18.2, 0.42, Y.turmeric);
      }
      // The machine that could work a field
      s.fill([rect(17.4, -1, 9.4, 5)], Y.turmeric, { angle: 0.05, len: 2.2 });
      s.fill([rect(18.8, -5, 4.4, 4)], Y.indigo, { angle: 1.5, len: 2 });
      s.knot(21, -3, 1, Y.rice);
      s.satin(
        [
          [26, -1],
          [27, -5.5],
          [25.6, -8],
        ],
        0.9,
        Y.ink,
      );
      s.leaf(25.6, -8, 3, 1.6, -2.2, Y.leaf, Y.paddy);
      for (const x of [19.2, 24.8]) {
        s.fill([ellipse(x, 5, 2.4)], Y.ink, { angle: 0.6, len: 1.6 });
        s.knot(x, 5, 1.1, Y.husk);
      }
    },
  },
  {
    id: 'the-detour',
    at: [80, 21.4],
    cloth: plain(Y.forest),
    hem: Y.shoot,
    sew(s) {
      const px = 6;
      const py = 13;
      const tokens = [Y.sky, Y.lotus, Y.turmeric, Y.rice, Y.shoot, Y.coral];
      const indent = [0, 1, 2, 2, 1, 2, 3, 1, 0];
      for (let k = 0; k < 9; k++) {
        const x = -25 + k * 3.35;
        const r = px - x;
        // The plan: straight on up the field. Only ever pencilled in.
        s.run(
          [
            [x, py - 3],
            [x, -21.5],
          ],
          Y.leaf,
          { len: 0.9, gap: 1.5, width: 0.34 },
        );
        // A furrow, then the turn.
        s.satin(
          [
            [x, 21.5],
            [x, py],
          ],
          2,
          pick(s, [Y.soil, Y.ochre, Y.soil]),
          { slant: 0.7 },
        );
        s.satin(
          ellipse(px, py, r, r, Math.PI, Math.PI * 1.5),
          2,
          (a, b) =>
            s.rnd() < (Math.atan2(b - py, px - a) / Math.PI) * -2
              ? tokens[k % 6]
              : s.rnd() < 0.5
                ? Y.soil
                : Y.ochre,
          { slant: 0.7 },
        );
        for (let y = 20.4; y > py - 1; y -= 2.1) {
          s.leaf(x, y, 1.7, 0.9, -0.7, Y.shoot, Y.leaf);
          s.leaf(x, y, 1.7, 0.9, Math.PI + 0.7, Y.shoot, Y.leaf);
        }
        // Lines of code.
        let at = px + 1.4 + indent[k] * 1.9;
        for (let n = 0; at < 26; n++) {
          const w = Math.min(2.2 + s.rnd() * 5.4, 27 - at);
          if (w > 1.2)
            s.satin(
              [
                [at, py - r],
                [at + w, py - r],
              ],
              1.9,
              tokens[(k + n * 2) % 6],
              { slant: 0.25 },
            );
          at += w + 1.2;
          if (n > 0 && s.rnd() < 0.3) break;
        }
      }
      for (let i = 0; i < 5; i++) seedling(s, 10.5 + i * 3.8, 21.6, 4.4, Y.shoot, Y.leaf);
    },
  },
  {
    id: 'age-16',
    at: [75.6, 13.6],
    cloth: plain(Y.mist, Y.rice),
    hem: Y.indigo,
    sew(s) {
      const kinds = ['apple', 'banana', 'orange'] as const;
      for (let row = 0; row < 2; row++)
        for (let col = 0; col < 3; col++) {
          const x = -18.6 + col * 18.6;
          const y = -10.4 + row * 20.8;
          const bad = row === 1 && col === 1;
          const box = close(rect(x - 8.2, y - 9, 16.4, 18));
          s.run(box, bad ? Y.madder : Y.sky, bad ? { len: 1.8, gap: 0, width: 0.9 } : { len: 1.2, gap: 1 });
          fruit(s, bad ? 'apple' : kinds[(col + row * 2) % 3], x, y, 17.5, bad);
          if (bad)
            for (const [a, b] of [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ] as Pt[]) {
              const c: Pt = [x + a * 8.2, y + b * 9];
              s.satin([c, [c[0] - a * 4, c[1]]], 1.5, Y.madder, { slant: 0.1 });
              s.satin([c, [c[0], c[1] - b * 4]], 1.5, Y.madder, { slant: 0.1 });
            }
        }
    },
  },
  {
    id: 'malaysia',
    at: [101.87, 2.94],
    cloth: plain(Y.coral, Y.coral),
    hem: Y.ink,
    sew(s) {
      s.fill([ellipse(3, -3, 15)], shade(s, [Y.straw, Y.turmeric, Y.turmeric], 3, -3, 15), {
        angle: 0,
        len: 2.4,
      });
      for (let i = 0; i < 20; i++) {
        const a = Math.PI + (i / 19) * Math.PI;
        s.run(
          [
            [3 + Math.cos(a) * 16.6, -3 + Math.sin(a) * 16.6],
            [3 + Math.cos(a) * (i % 2 ? 18.6 : 20.4), -3 + Math.sin(a) * (i % 2 ? 18.6 : 20.4)],
          ],
          Y.straw,
          { gap: 0, len: 2 },
        );
      }
      // Campus hills, hall and clock tower
      s.fill(svg('M-27 9 C-18 -1 -10 2 -4 6 C6 0 16 -3 27 6 L27 12 L-27 12 Z'), Y.forest, {
        angle: 0.5,
        len: 2.4,
      });
      s.fill([rect(-14, 2, 34, 9)], Y.rice, { angle: 1.57, len: 2.4 });
      s.fill(svg('M-15.4 2.2 L-12 -1.4 L18 -1.4 L21.4 2.2 Z'), Y.wine, { angle: 1.2, len: Infinity });
      s.fill([rect(-1, -13, 8, 24)], Y.rice, { angle: 0, len: 2 });
      s.fill(svg('M-2 -13 L-0.6 -16 L6.6 -16 L8 -13 Z'), Y.husk, { angle: 1.57, len: Infinity });
      s.fill(svg('M0 -16 C0 -19.6 2 -20.6 3 -22 C4 -20.6 6 -19.6 6 -16 Z'), Y.paddy, {
        angle: 1.57,
        len: 1.8,
      });
      s.fill([ellipse(3, -8.6, 2.5)], Y.ink, { angle: 0.7, len: Infinity });
      s.stitch([3, -8.6], [3, -10.4], Y.rice, 0.4);
      s.stitch([3, -8.6], [4.3, -8], Y.rice, 0.4);
      for (const x of [-11.6, -8, -4.4, 10, 13.6, 17.2])
        s.fill(place(svg('M-1 3 L-1 -1 C-1 -2.4 1 -2.4 1 -1 L1 3 Z'), x, 6.4), Y.indigo, {
          angle: 1.57,
          len: Infinity,
        });
      for (const y of [-3.6, 1.4])
        for (const x of [1.4, 4.6])
          s.satin(
            [
              [x, y],
              [x, y + 2.6],
            ],
            1.1,
            Y.indigo,
            { slant: 0 },
          );
      s.fill(svg('M1.4 11 L1.4 7.4 C1.4 5.6 4.6 5.6 4.6 7.4 L4.6 11 Z'), Y.ink, {
        angle: 1.57,
        len: Infinity,
      });
      // The lake
      s.fill([rect(-27.4, 11, 54.8, 10.4)], pick(s, [Y.indigo, Y.indigo, Y.sky]), { angle: 0, len: 3.6 });
      for (let y = 12; y < 21; y += 1.3)
        s.run(
          [
            [-1.6 + s.rnd() * 2, y],
            [5.6 + s.rnd() * 2, y],
          ],
          y % 2 > 1 ? Y.straw : Y.rice,
          { len: 1.6, gap: 0.8 },
        );
      palm(s, -19.5, 13, 18);
      palm(s, -25.2, 13.4, 12);
      palm(s, 24, 13.2, 15);
      // The flight in
      s.run(
        smooth([
          [-27, -8],
          [-22, -14],
          [-14, -18.4],
        ]),
        Y.rice,
        { len: 1.3, gap: 1 },
      );
      s.fill(
        place(
          svg(
            'M0 -3.4 C0.8 -3.4 0.8 -1.6 0.8 -0.8 L4 1.4 L4 2.3 L0.8 1.4 L0.6 3 L1.7 4 L1.7 4.6 L0 4.1 L-1.7 4.6 L-1.7 4 L-0.6 3 L-0.8 1.4 L-4 2.3 L-4 1.4 L-0.8 -0.8 C-0.8 -1.6 -0.8 -3.4 0 -3.4 Z',
          ),
          -11,
          -19,
          0.8,
          1.2,
        ),
        Y.rice,
        { angle: -0.3, len: Infinity, width: 0.36 },
      );
    },
  },
  {
    id: 'seeds',
    at: [106.4, 5.2],
    cloth: plain(Y.ink),
    hem: Y.turmeric,
    sew(s) {
      const L = -14.2;
      const R = 14.2;
      // Left: the seed as it is.
      s.run(close(rect(L - 12.6, -20, 25.2, 40)), Y.sky, { len: 1.2, gap: 1 });
      const put = (p: Path, x: number) => p.map((q): Pt => [q[0] + x, q[1]]);
      s.satin(put(ROOT, L), rootWidth, shade(s, [Y.rice, Y.rice, Y.husk], L, -2, 22), {
        slant: 0.35,
        width: 0.36,
      });
      for (let i = 14; i < ROOT.length - 3; i += 3) {
        const [x, y] = ROOT[i];
        s.stitch([L + x, y], [L + x + 2.6, y + 0.8], Y.husk, 0.16);
        s.stitch([L + x, y], [L + x - 2.6, y + 1], Y.husk, 0.16);
      }
      s.fill(
        [put(BEAN, L)],
        shade(s, [Y.rice, Y.straw, Y.straw, Y.turmeric, Y.ochre], L - 2.4, -11.4, 10.5),
        { angle: 0.35, len: 1.8 },
      );
      s.satin(
        [
          [L + 3.2, -10.4],
          [L + 5.4, -8.2],
        ],
        0.9,
        Y.soil,
      );
      // Right: the same seed as the model labels it, one cross per pixel.
      const cell = 1.26;
      for (let j = 0; j < 31; j++)
        for (let i = 0; i < 19; i++) {
          const x = (i - 9) * cell;
          const y = (j - 15) * cell;
          const bean = (x / 7.6) ** 2 + ((y + 9) / 5.8) ** 2 < 1;
          const root = !bean && onRoot(x, y);
          s.cross(R + x, y, cell, bean ? Y.turmeric : root ? Y.coral : Y.indigo, bean || root ? 0.46 : 0.3);
        }
    },
  },
  {
    id: 'farmer-buddy',
    at: [110.8, 2.2],
    cloth: plain(Y.straw, Y.turmeric),
    hem: Y.forest,
    sew(s) {
      for (const p of [
        [
          [-15, -11],
          [-6, -5],
        ],
        [
          [15, -11],
          [6, -5],
        ],
        [
          [-15, 11],
          [-6, 6],
        ],
        [
          [15, 11],
          [6, 6],
        ],
      ] as Path[])
        s.run(p, Y.madder, { len: 1.3, gap: 0.9, width: 0.6 });
      // The phone, checking a leaf
      s.fill(
        svg(
          'M-8 -19 C-8 -21 -7 -22 -5 -22 L5 -22 C7 -22 8 -21 8 -19 L8 19 C8 21 7 22 5 22 L-5 22 C-7 22 -8 21 -8 19 Z',
        ),
        Y.ink,
        { angle: 0.1, len: 2.4 },
      );
      s.fill([rect(-6.4, -18.4, 12.8, 35)], Y.rice, { angle: 1.57, len: 2.4 });
      s.knot(0, 19.4, 1.1, Y.husk);
      s.leaf(-4.2, 8.6, 19, 10, -1.12, Y.leaf, Y.paddy);
      s.satin(
        [
          [-4.2, 8.6],
          [-5.2, 11.4],
        ],
        0.8,
        Y.paddy,
      );
      for (const [x, y, r] of [
        [-1, 0.6, 1.1],
        [2.2, -3.4, 0.9],
        [0.4, -5.8, 0.7],
      ]) {
        s.fill([ellipse(x, y, r + 0.5)], Y.turmeric, { angle: 0, len: Infinity });
        s.fill([ellipse(x, y, r * 0.6)], Y.soil, { angle: 0.8, len: Infinity });
      }
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const c: Pt = [a * 5, -2 + b * 10];
        s.run([[c[0] - a * 2.6, c[1]], c, [c[0], c[1] - b * 2.6]], Y.madder, {
          gap: 0,
          len: 1.3,
          width: 0.6,
        });
      }
      for (const [y, w] of [
        [12, 9],
        [14, 6],
      ])
        s.satin(
          [
            [-4.6, y],
            [-4.6 + w, y],
          ],
          0.9,
          Y.sky,
          { slant: 0.1 },
        );
      // Worker with a body camera
      person(s, -20, -11, 0.82, Y.indigo, Y.ochre);
      s.fill([rect(-21.5, -5.4, 3, 2.6)], Y.ink, { angle: 0, len: Infinity });
      s.knot(-20, -4.1, 0.8, Y.madder);
      // The agronomist's answer
      s.fill(svg('M12.6 -18.6 L26.6 -18.6 L26.6 -8.6 L18.4 -8.6 L14.6 -5 L15 -8.6 L12.6 -8.6 Z'), Y.paddy, {
        angle: 0.4,
        len: 2.2,
      });
      for (const [y, w] of [
        [-16, 10],
        [-13.6, 8],
        [-11.2, 5],
      ])
        s.satin(
          [
            [14.6, y],
            [14.6 + w, y],
          ],
          0.9,
          Y.rice,
          { slant: 0.1 },
        );
      // Irrigation on a timer
      s.satin(ellipse(-20, 11, 7.4, 7.4, -Math.PI / 2, Math.PI * 1.05), 1.3, Y.indigo, { slant: 0.2 });
      s.fill(
        svg(
          'M-20 4.6 C-17.6 8.6 -15.8 10.6 -15.8 13 C-15.8 15.4 -17.6 17 -20 17 C-22.4 17 -24.2 15.4 -24.2 13 C-24.2 10.6 -22.4 8.6 -20 4.6 Z',
        ),
        shade(s, [Y.rice, Y.mist, Y.sky, Y.sky], -21.4, 12, 7),
        { angle: 1.4, len: 1.8 },
      );
      // Sensor readings
      s.run(
        [
          [12.6, 4.6],
          [12.6, 18],
          [27, 18],
        ],
        Y.ink,
        { gap: 0, len: 1.6, width: 0.6 },
      );
      s.satin(
        [
          [14, 15],
          [17, 11.6],
          [19.6, 13.4],
          [22.6, 8],
          [26.4, 5.8],
        ],
        1.1,
        Y.madder,
        { slant: 0.2 },
      );
      for (const p of [
        [14, 15],
        [17, 11.6],
        [19.6, 13.4],
        [22.6, 8],
        [26.4, 5.8],
      ] as Pt[])
        s.knot(p[0], p[1], 1.1, Y.rice);
    },
  },
  {
    id: 'back-for-more',
    at: [115.6, 5.4],
    cloth: plain(Y.mist, Y.petal),
    hem: Y.paddy,
    sew(s) {
      s.fill([ellipse(12, -13, 5)], Y.madder, { angle: 0, len: Infinity });
      for (const [x, y] of [
        [-4, -17],
        [-0.4, -15.4],
        [3, -18.4],
      ])
        s.run(
          [
            [x - 1.5, y - 0.8],
            [x, y],
            [x + 1.5, y - 0.8],
          ],
          Y.ink,
          { gap: 0, len: 1.5, width: 0.36 },
        );
      s.fill(
        svg('M-28 -4 C-18 -14 -8 -8 0 -6 C10 -14 20 -9 28 -5 L28 4 L-28 4 Z'),
        pick(s, [Y.sky, Y.sky, Y.mist]),
        { angle: 0.7, len: 2.6 },
      );
      s.fill(svg('M-28 2 C-16 -6 -6 -2 4 0 C14 -4 22 -2 28 0 L28 8 L-28 8 Z'), Y.paddy, {
        angle: -0.5,
        len: 2.6,
      });
      // Crop rows running to the horizon
      const far: Pt = [17, 0];
      for (let i = 0; i < 11; i++) {
        const a = -3 + i * 5.2;
        const b = a + 5.2;
        const t = 0.1;
        const strip: Path = [
          [a, 21.6],
          [b, 21.6],
          [far[0] + (b - far[0]) * t, 2],
          [far[0] + (a - far[0]) * t, 2],
        ];
        s.fill([strip.map(([x, y]): Pt => [Math.min(x, 27.8), y])], i % 2 ? Y.turmeric : Y.leaf, {
          angle: Math.atan2(19.6, (a - far[0]) * (1 - t)),
          len: 2.4,
        });
      }
      // The river, then the forest
      s.fill(
        svg('M3 2 C-6 6 6 10 -2 14 C-6 17 -6 19 -5 21.6 L3 21.6 C2 18 8 15 7 11 C6 7 0 6 6 2 Z'),
        pick(s, [Y.indigo, Y.sky, Y.indigo]),
        { angle: 1.25, len: 3 },
      );
      s.fill(svg('M-28 5 C-18 2 -8 4 -3 8 C-1 12 -8 14 -8 21.6 L-28 21.6 Z'), Y.forest, {
        angle: 0.2,
        len: 2.6,
      });
      const greens: [Yarn, Yarn][] = [
        [Y.leaf, Y.paddy],
        [Y.paddy, Y.forest],
        [Y.shoot, Y.leaf],
        [Y.paddy, Y.forest],
      ];
      [
        [-24, 7, 13],
        [-17, 6.4, 15],
        [-10.4, 7.6, 12],
        [-21, 13, 16],
        [-13.6, 13.4, 14],
        [-6.6, 13, 9],
        [-25, 20.4, 15],
        [-17.6, 20.8, 17],
        [-11, 20.6, 12],
      ].forEach(([x, y, h], i) => tree(s, x, y, h, greens[i % 4]));
    },
  },
  {
    id: 'community',
    at: [111.6, 8.6],
    cloth: plain(Y.madder, Y.wine),
    hem: Y.straw,
    sew(s) {
      // String art: each nail joined to the one at twice its number. Everyone ends up connected.
      const n = 72;
      const r = 15.4;
      const nail = (i: number): Pt => [
        Math.cos((i / n) * Math.PI * 2 - Math.PI / 2) * r,
        Math.sin((i / n) * Math.PI * 2 - Math.PI / 2) * r,
      ];
      const yarns = [Y.turmeric, Y.straw, Y.lotus, Y.rice];
      for (let i = 1; i < n; i++) s.stitch(nail(i), nail((i * 2) % n), yarns[Math.floor((i / n) * 4)], 0.26);
      for (let i = 0; i < n; i += 2) s.knot(...nail(i), 0.5, Y.husk);
      // People around it, seen from above
      const shirts = [
        Y.turmeric,
        Y.sky,
        Y.leaf,
        Y.lotus,
        Y.rice,
        Y.coral,
        Y.indigo,
        Y.shoot,
        Y.ochre,
        Y.mist,
      ];
      const hair = [Y.ink, Y.bark, Y.ink, Y.soil, Y.ink, Y.bark];
      shirts.forEach((c, i) => {
        const a = (i / shirts.length) * Math.PI * 2 - Math.PI / 2 + 0.31;
        const [x, y] = [Math.cos(a) * 19.4 * 1.18, Math.sin(a) * 18.6];
        s.fill(place([ellipse(0, 0, 4.1, 2)], x, y, 1, a + Math.PI / 2), c, { angle: a, len: Infinity });
        s.fill([ellipse(x - Math.cos(a) * 0.3, y - Math.sin(a) * 0.3, 1.8)], hair[i % 6], {
          angle: a + 0.9,
          len: Infinity,
        });
      });
    },
  },
  {
    id: 'now-odisha',
    at: [85.4, 21.2],
    cloth: plain(Y.husk, Y.rice),
    hem: Y.soil,
    sew(s) {
      // Bare cloth: the fields are marked out, hardly any are sown.
      const cols = 6;
      const rows = 5;
      const pt = Array.from({ length: (cols + 1) * (rows + 1) }, (_, i): Pt => {
        const c = i % (cols + 1);
        const r = Math.floor(i / (cols + 1));
        const loose = (edge: boolean) => (edge ? 0 : (s.rnd() - 0.5) * 4);
        return [
          -26.4 + c * 8.8 + loose(c === 0 || c === cols),
          -20.6 + r * 8.24 + loose(r === 0 || r === rows),
        ];
      });
      const cellAt = (c: number, r: number): Path => {
        const i = r * (cols + 1) + c;
        return [pt[i], pt[i + 1], pt[i + cols + 2], pt[i + cols + 1]];
      };
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const q = cellAt(c, r);
          s.run(close(q), Y.soil, { len: 0.9, gap: 0.8, width: 0.3 });
          const mid: Pt = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
          const kind = (c * 5 + r * 3) % 7;
          if (kind < 4)
            // rice stubble
            for (let j = -2; j <= 2; j++)
              for (let i = -2; i <= 2; i++)
                s.stitch(
                  [mid[0] + i * 1.35, mid[1] + j * 1.2 + 0.4],
                  [mid[0] + i * 1.35 + 0.2, mid[1] + j * 1.2 - 0.4],
                  Y.ochre,
                  0.3,
                );
        }
      for (const [c, r, part] of [
        [1, 3, 4],
        [2, 3, 2],
        [4, 1, 3],
      ]) {
        const q = cellAt(c, r);
        for (let j = 0; j < part; j++)
          for (let i = 0; i < 4; i++) {
            const x = q[0][0] + 1.9 + i * 1.7;
            const y = q[0][1] + 2.4 + j * 1.6;
            s.leaf(x, y, 1.5, 0.8, -0.7, Y.leaf, Y.paddy, 0.3);
            s.leaf(x, y, 1.5, 0.8, Math.PI + 0.7, Y.leaf, Y.paddy, 0.3);
          }
      }
      // Sentinel-1, and the pass it is measuring
      const sat: Pt = [20, -17];
      for (let i = 0; i < 9; i++) {
        const to: Pt = [-24 + i * 4.2, 19.4 - i * 0.6];
        const len = Math.hypot(to[0] - sat[0], to[1] - sat[1]);
        const from = along([sat, to], 6);
        s.run([from, along([sat, to], len)], i % 2 ? Y.indigo : Y.sky, { len: 1.4, gap: 1.5, width: 0.34 });
      }
      const body = (p: Path[]) => place(p, sat[0], sat[1], 1, 0.6);
      s.fill(body([rect(-7.4, -1.5, 5, 3)]), Y.indigo, { angle: 0.6 + 1.57, len: Infinity });
      s.fill(body([rect(2.4, -1.5, 5, 3)]), Y.indigo, { angle: 0.6 + 1.57, len: Infinity });
      s.fill(body([rect(-2, -2, 4, 4)]), Y.turmeric, { angle: 0.6, len: Infinity });
      s.fill(body([rect(-4.6, 2.6, 9.2, 1.2)]), Y.rice, { angle: 0.6, len: 2 });
    },
  },
  {
    id: 'home',
    at: [80.4, 13.2],
    cloth: madras('home', [Y.madder, Y.turmeric, Y.indigo, Y.paddy]),
    hem: Y.ink,
    sew(s) {
      const R = 19;
      const inside = (shape: (x: number, y: number) => boolean) => (x: number, y: number) =>
        x * x + y * y < R * R && shape(x, y);
      const box: [number, number, number, number] = [-R, -R, R, R];
      const shore = (x: number) => 7 + Math.sin(x * 0.28) * 1.1 + x * 0.16;
      s.fillWhere(
        inside((_, y) => y < 2.2),
        box,
        (_, y) =>
          [Y.lotus, Y.petal, Y.straw, Y.turmeric][
            Math.min(3, Math.max(0, Math.floor((y + 19 + (s.rnd() - 0.5) * 4) / 5.4)))
          ],
        { len: 2.6, angle: 0 },
      );
      s.fillWhere(
        inside((x, y) => y >= 2.2 && y < shore(x)),
        box,
        pick(s, [Y.indigo, Y.indigo, Y.sky]),
        { len: 3, angle: 0 },
      );
      s.fillWhere(
        inside((x, y) => y >= shore(x)),
        box,
        pick(s, [Y.straw, Y.straw, Y.turmeric]),
        { len: 2.2, angle: 0.35 },
      );
      s.satin(
        Array.from({ length: 40 }, (_, i): Pt => [-17 + i * 0.86, shore(-17 + i * 0.86)]),
        1.3,
        Y.rice,
      );
      s.run(
        Array.from({ length: 38 }, (_, i): Pt => [-16.4 + i * 0.86, shore(-16.4 + i * 0.86) - 2.1]),
        Y.mist,
        { len: 1.6, gap: 0.9 },
      );
      s.fill([ellipse(-7, 0.8, 5, 5, Math.PI, Math.PI * 2)], Y.madder, { angle: 0, len: Infinity });
      // The lighthouse at the Marina
      for (let i = 0; i < 6; i++) {
        const y0 = 11 - i * 3.6;
        const w = (t: number) => 2.9 - t * 0.2;
        s.fill(
          [
            [
              [7.5 - w(i), y0],
              [7.5 + w(i), y0],
              [7.5 + w(i + 1), y0 - 3.6],
              [7.5 - w(i + 1), y0 - 3.6],
            ],
          ],
          i % 2 ? Y.rice : Y.madder,
          { angle: 0, len: Infinity },
        );
      }
      s.satin(
        [
          [4.6, -10.8],
          [10.4, -10.8],
        ],
        1,
        Y.ink,
        { slant: 0 },
      );
      s.fill([rect(6, -14, 3, 2.8)], Y.turmeric, { angle: 1.57, len: Infinity });
      s.fill(svg('M5.2 -14 L7.5 -17 L9.8 -14 Z'), Y.madder, { angle: 1.57, len: Infinity });
      // A fishing boat coming in
      s.fill(svg('M-13.6 4.4 C-11 6.8 -5.6 6.8 -2.4 3.8 C-6 5 -10 5 -13.6 4.4 Z'), Y.soil, {
        angle: 0,
        len: 2,
      });
      s.fill(svg('M-8.4 3.8 L-8.4 -5.6 C-4.6 -3 -3.4 0 -3.4 3 Z'), Y.rice, { angle: 1.2, len: 2 });
      s.satin(
        [
          [-8.6, 4.4],
          [-8.6, -6.2],
        ],
        0.6,
        Y.bark,
      );
      s.satin(close(ellipse(0, 0, R + 0.4)), 1.9, Y.ink, { slant: 0.12 });
    },
  },
];
