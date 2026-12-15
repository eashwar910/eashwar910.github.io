import type { Section } from '../content/landmarks';
import { plain, type Sett } from './plaid';
import { pick, shade } from './scenes';
import { close, ellipse, place, rect, svg, type Path, type Pt, type Sampler } from './stitch';
import { Y, type Yarn } from './yarn';

/** Radius of a landmark patch in its own units. */
export const BADGE = 22;

export interface Badge {
  cloth: Sett;
  rim: Yarn;
  sew(s: Sampler): void;
}

const R = BADGE - 1;
const round = (
  s: Sampler,
  yes: (x: number, y: number) => boolean,
  colour: Parameters<Sampler['fill']>[1],
  angle = 0,
  len = 2.4,
) => s.fillWhere((x, y) => x * x + y * y < R * R && yes(x, y), [-R, -R, R, R], colour, { angle, len });

/** The thick overlocked rim every souvenir patch has. */
export const rim = (s: Sampler, colour: Yarn) =>
  s.satin(close(ellipse(0, 0, BADGE - 0.6)), 2.4, colour, { slant: 0.14 });

/** One souvenir patch per landmark in content/landmarks.ts. */
export const badges: Record<Section, Badge> = {
  // Marina Beach, Chennai
  timeline: {
    cloth: plain(Y.turmeric),
    rim: Y.sky,
    sew(s) {
      round(
        s,
        (_, y) => y < -1,
        (_, y) =>
          [Y.coral, Y.coral, Y.turmeric, Y.straw][
            Math.min(3, Math.max(0, Math.floor((y + 21 + s.rnd() * 3) / 5.5)))
          ],
      );
      s.fill([ellipse(5, -1, 7.5, 7.5, Math.PI, Math.PI * 2)], Y.madder, { len: Infinity });
      const shore = (x: number) => 9 + Math.sin(x * 0.2 + 1) * 1.6;
      round(s, (x, y) => y >= -1 && y < shore(x), pick(s, [Y.indigo, Y.indigo, Y.sky]), 0, 3);
      round(s, (x, y) => y >= shore(x), pick(s, [Y.straw, Y.straw, Y.husk]), 0.3);
      for (const [k, c] of [
        [0, Y.rice],
        [2.6, Y.mist],
        [5, Y.rice],
      ] as const)
        s.satin(
          Array.from({ length: 46 }, (_, i): Pt => [
            -17.5 + i * 0.78 + k * 0.3,
            shore(-17.5 + i * 0.78) - k + Math.sin(i * 0.9) * 0.35,
          ]),
          k ? 0.7 : 1.5,
          c,
        );
      // Kite over the sand
      s.fill(svg('M-9 -16 L-4.6 -12 L-8 -6.6 L-12.6 -10.8 Z'), Y.paddy, { angle: 0.8, len: Infinity });
      for (const spar of svg('M-9 -16 L-8 -6.6 M-4.6 -12 L-12.6 -10.8'))
        s.run(spar, Y.rice, { gap: 0, width: 0.36 });
      s.run(svg('M-8 -6.6 C-4 -2 -10 4 -3 13')[0], Y.ink, { gap: 0, len: 1.4, width: 0.3 });
      s.satin(
        [
          [-3, 13],
          [-3.4, 16],
        ],
        1.8,
        Y.lotus,
      );
      s.knot(-3, 12.2, 0.9, Y.bark);
    },
  },
  // Pyramids of Giza
  'rice-fallow': {
    cloth: plain(Y.mist),
    rim: Y.madder,
    sew(s) {
      round(
        s,
        (_, y) => y < 8,
        (_, y) => (y + s.rnd() * 5 < -6 ? Y.sky : Y.mist),
      );
      s.fill([ellipse(11, -10, 4)], Y.turmeric, { angle: 0.5, len: Infinity });
      const pyramid = (x: number, y: number, w: number, h: number, light: Yarn, dark: Yarn) => {
        s.fill(
          [
            [
              [x, y - h],
              [x + w * 0.16, y],
              [x - w / 2, y],
            ],
          ],
          light,
          { angle: 0, len: 2.2 },
        );
        s.fill(
          [
            [
              [x, y - h],
              [x + w / 2, y - h * 0.06],
              [x + w * 0.16, y],
            ],
          ],
          dark,
          { angle: 0.18, len: 2.2 },
        );
      };
      pyramid(10.5, 7.6, 17, 11, Y.straw, Y.ochre);
      pyramid(-2, 8.4, 26, 19, Y.turmeric, Y.soil);
      pyramid(-12.6, 9.4, 11, 7, Y.straw, Y.ochre);
      round(
        s,
        (x, y) => y >= 6.6 + Math.sin(x * 0.17) * 1.2,
        pick(s, [Y.turmeric, Y.straw, Y.ochre]),
        0.12,
        2.8,
      );
      for (let i = 0; i < 3; i++)
        s.run(
          Array.from({ length: 22 }, (_, k): Pt => [
            -13 + k * 1.2 + i,
            12 + i * 2.4 + Math.sin(k * 0.5 + i) * 0.5,
          ]),
          Y.soil,
          { len: 1.5, gap: 1, width: 0.34 },
        );
    },
  },
  // Genghis Khan Statue, Mongolia
  projects: {
    cloth: plain(Y.paddy),
    rim: Y.turmeric,
    sew(s) {
      round(
        s,
        (_, y) => y < 9,
        (_, y) => (y + s.rnd() * 6 < -2 ? Y.indigo : Y.sky),
      );
      round(s, (x, y) => y >= 5 + Math.sin(x * 0.2) * 2.4, pick(s, [Y.leaf, Y.paddy, Y.shoot]), 0.15);
      // Rotunda
      s.fill([rect(-10, 9.4, 20, 5.4)], Y.rice, { angle: 1.57, len: Infinity });
      for (let x = -8.4; x <= 8.5; x += 2.8)
        s.satin(
          [
            [x, 10.6],
            [x, 14.4],
          ],
          1,
          Y.ochre,
          { slant: 0 },
        );
      s.satin(
        [
          [-11.4, 8.8],
          [11.4, 8.8],
        ],
        1.6,
        Y.husk,
        { slant: 0 },
      );
      s.satin(
        [
          [-12, 15.2],
          [12, 15.2],
        ],
        1.6,
        Y.husk,
        { slant: 0 },
      );
      // Horse and rider in steel
      const steel = shade(s, [Y.rice, Y.rice, Y.husk, Y.mist], -2, -10, 20);
      for (const leg of [
        'M-6.4 2 L-7.4 5 L-6 8',
        'M-4.4 2 L-4.8 5.2 L-3.6 8',
        'M4.6 1.6 L5.4 4.8 L4.6 8',
        'M6.6 1 L8.4 3.2 L8 6',
      ])
        s.satin(svg(leg)[0].slice(), 1.5, Y.husk, { slant: 0.1 });
      s.satin(svg('M-7.6 -2.4 C-11 -2 -11 2 -10.4 5')[0], (t) => 1.6 - t * 0.8, Y.husk);
      s.fill(
        svg(
          'M-8 -1.6 C-8 -4.4 -4 -4.4 0 -3.4 C3 -3.6 5 -5 6.4 -8 L8.4 -11.2 L9 -9.6 L12.6 -6.2 L11.6 -4.4 L9 -5.2 C8.6 -1 8 2.4 5.4 3 C1 3.6 -3 3.8 -6 3.4 C-7.6 2.6 -8 0 -8 -1.6 Z',
        ),
        steel,
        { angle: 0.35, len: 2 },
      );
      s.run(svg('M6.4 -8 C5 -5.4 3 -3.8 1.6 -3.4')[0], Y.ink, { gap: 0, len: 1, width: 0.6 });
      s.knot(9.2, -7.4, 0.5, Y.ink);
      s.fill(
        svg('M-4.6 -2.6 C-4.8 -7 -3.6 -10 -1 -10.4 C1.6 -10 2.4 -7 2 -2.8 L3.4 0.6 L0.8 1 L-0.6 -2.4 Z'),
        steel,
        { angle: 1.3, len: 1.8 },
      );
      s.satin(
        [
          [1.4, -8.4],
          [4.4, -5.6],
          [4.6, -3.6],
        ],
        1.3,
        Y.husk,
      );
      s.run(
        [
          [4.6, -4.6],
          [4.8, 0.4],
        ],
        Y.turmeric,
        { gap: 0, width: 0.6 },
      );
      s.fill([ellipse(-0.8, -12, 1.8, 2)], Y.husk, { angle: 0, len: Infinity });
      s.fill(svg('M-3.2 -12.6 C-3 -15.4 1.4 -15.4 1.6 -12.6 Z'), Y.rice, { angle: 1.57, len: Infinity });
      s.satin(
        [
          [-0.8, -14.6],
          [-0.8, -16.4],
        ],
        0.8,
        Y.turmeric,
      );
    },
  },
  // Petronas Twin Towers, Kuala Lumpur
  about: {
    cloth: plain(Y.ink),
    rim: Y.coral,
    sew(s) {
      round(
        s,
        () => true,
        (_, y) => (y + s.rnd() * 9 > 9 ? Y.wine : y + s.rnd() * 9 > 1 ? Y.indigo : Y.ink),
        0,
        3,
      );
      for (const [x, y] of [
        [-14, -11],
        [-12.4, -5],
        [-2, -17],
        [2.6, -5.4],
        [-2.4, -3],
        [12.6, -12],
        [14.8, -6],
        [12, -2],
        [-16.4, -2.6],
        [3, -15.4],
      ])
        s.knot(x, y, 0.42, Y.straw);
      s.fill([ellipse(0, -11, 2.6)], Y.straw, { angle: 0.4, len: Infinity });
      for (let i = 0; i < 8; i++)
        s.satin(
          [
            [-11.8 + i * 3.4, 16],
            [-11.8 + i * 3.4, 12.4 - s.rnd() * 5],
          ],
          2.7,
          i % 2 ? Y.indigo : Y.forest,
          { slant: 0 },
        );
      for (const x of [-7, 7]) {
        const tiers: [number, number, number][] = [
          [16.4, 0, 7.2],
          [0, -5, 6],
          [-5, -9, 4.6],
          [-9, -12, 3.2],
          [-12, -13.8, 1.8],
        ];
        for (const [y0, y1, w] of tiers) {
          s.fill(
            [rect(x - w / 2, y1, w, y0 - y1)],
            (px) => (px < x - w * 0.16 ? Y.rice : px < x + w * 0.2 ? Y.mist : Y.sky),
            { angle: 1.57, len: 1.7 },
          );
          for (let y = y1 + 1; y < y0; y += 1.7)
            s.run(
              [
                [x - w / 2 + 0.4, y],
                [x + w / 2 - 0.4, y],
              ],
              Y.turmeric,
              { len: 0.9, gap: 0.6, width: 0.34 },
            );
        }
        s.stitch([x, -13.6], [x, -18.4], Y.rice, 0.5);
      }
      s.satin(
        [
          [-3.6, 3.6],
          [3.6, 3.6],
        ],
        1.5,
        Y.rice,
        { slant: 0 },
      );
      s.run(
        [
          [-3, 8],
          [0, 4.6],
          [3, 8],
        ],
        Y.rice,
        { gap: 0, len: 1.4, width: 0.5 },
      );
    },
  },
  // Moai, Easter Island
  skills: {
    cloth: plain(Y.sky),
    rim: Y.forest,
    sew(s) {
      round(
        s,
        (_, y) => y < 11,
        (_, y) => (y + s.rnd() * 7 < -3 ? Y.lotus : y + s.rnd() * 5 < 5 ? Y.petal : Y.straw),
      );
      const stone = (x: number, y: number, k: number) => {
        const put = (d: string) => place(svg(d), x, y, k);
        s.fill(
          put(
            'M-6.6 -13 C-5 -15 4 -15 6 -13.4 C7.4 -8 7.6 2 6.6 8 C5.4 11 5 12 6 16 L-6 16 C-5 12 -5.6 11 -7 8 C-8 2 -8 -8 -6.6 -13 Z',
          ),
          shade(s, [Y.husk, Y.mist, Y.sky, Y.indigo], x - 5 * k, y - 8 * k, 26 * k),
          { angle: 1.45, len: 2.2 },
        );
        s.fill(put('M-7.4 -9 C-4 -10.4 4 -10.4 7 -9.2 L6.6 -6.6 C3 -7.4 -3.4 -7.4 -7 -6.4 Z'), Y.husk, {
          angle: 0,
          len: 2,
        });
        for (const e of [-3.6, 3.4])
          s.fill(place([ellipse(0, 0, 2.1, 1.3)], x + e * k, y - 5.4 * k, k), Y.ink, {
            angle: 0,
            len: Infinity,
          });
        s.fill(put('M-1.2 -7 L1.2 -7 L2.4 2.4 C1 3.6 -1.2 3.6 -2.4 2.4 Z'), Y.rice, { angle: 1.57, len: 2 });
        s.satin(put('M-3.6 6 C-1 5 1 5 3.6 6')[0], 1.3 * k, Y.ink, { slant: 0 });
        s.satin(put('M-7.8 -6 L-8.4 2')[0], 1.5 * k, Y.sky, { slant: 0.1 });
      };
      stone(11.8, 4, 0.56);
      stone(-3, 0.4, 1);
      round(s, (x, y) => y >= 12 - Math.sin(x * 0.12 + 1) * 2, pick(s, [Y.leaf, Y.paddy, Y.shoot]), -0.2);
    },
  },
  // Christ the Redeemer, Rio de Janeiro
  contact: {
    cloth: plain(Y.turmeric),
    rim: Y.paddy,
    sew(s) {
      round(
        s,
        () => true,
        (_, y) => (y + s.rnd() * 8 < 2 ? Y.sky : y + s.rnd() * 5 < 9 ? Y.mist : Y.indigo),
      );
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        s.run(
          [
            [Math.cos(a) * 9, -6 + Math.sin(a) * 9],
            [Math.cos(a) * (i % 2 ? 12 : 14.4), -6 + Math.sin(a) * (i % 2 ? 12 : 14.4)],
          ],
          Y.straw,
          { gap: 0, len: 2, width: 0.6 },
        );
      }
      s.fill([ellipse(0, -6, 8)], Y.turmeric, { angle: 0, len: 2.4 });
      round(s, (x, y) => y > 8.6 + Math.abs(x) * 0.62, pick(s, [Y.forest, Y.paddy]), 1.1);
      round(
        s,
        (x, y) => y > 11 + Math.abs(x - 14) * 0.5 || y > 12 + Math.abs(x + 14) * 0.5,
        pick(s, [Y.paddy, Y.leaf]),
        -0.9,
      );
      const stone = shade(s, [Y.rice, Y.rice, Y.husk], -2, -10, 22);
      s.fill([rect(-3.4, 9, 6.8, 2.6)], Y.husk, { angle: 0, len: 2 });
      s.fill(
        svg(
          'M-15.4 -7.6 L-14.8 -9.2 L-4 -9.8 L4 -9.8 L14.8 -9.2 L15.4 -7.6 L14 -7 L8 -5.6 L3.4 -4 L3.8 9.4 L-3.8 9.4 L-3.4 -4 L-8 -5.6 L-14 -7 Z',
        ),
        stone,
        { angle: 1.5, len: 2 },
      );
      s.fill([ellipse(0, -12.4, 1.9, 2.5)], Y.rice, { angle: 0, len: Infinity });
      for (const d of [
        'M-2 -8 C-1.6 -2 -2 4 -2.2 9',
        'M2 -8 C1.4 -2 1.8 4 2 9',
        'M0 -5 L0.2 9',
        'M-9 -8.2 L-6 -6.4',
        'M9 -8.2 L6 -6.4',
      ])
        s.run(svg(d)[0], Y.sky, { gap: 0, len: 1.6, width: 0.32 });
    },
  },
  // Colosseum, Rome
  lab: {
    cloth: plain(Y.leaf),
    rim: Y.wine,
    sew(s) {
      round(
        s,
        (_, y) => y < 9,
        (_, y) => (y + s.rnd() * 7 < -5 ? Y.lotus : y + s.rnd() * 5 < 3 ? Y.petal : Y.rice),
      );
      const wall: Path = svg(
        'M-17 10 L-17 -6 L-9 -8.6 L-8.4 -11 L2 -11.6 L2.6 -8 L7 -7 L7.4 -2.4 L12 -1.6 L12.4 2 L17 2.6 L17 10 Z',
      )[0];
      s.fill([wall], shade(s, [Y.straw, Y.straw, Y.turmeric, Y.ochre], -8, -4, 30), { angle: 0, len: 2.2 });
      const arch = 'M-0.9 1.7 L-0.9 -0.6 C-0.9 -2 0.9 -2 0.9 -0.6 L0.9 1.7 Z';
      for (const [y, from, to] of [
        [7, -15.4, 15.6],
        [1.4, -15.4, 10.4],
        [-4, -15.4, 5.8],
      ])
        for (let x = from; x <= to; x += 2.82)
          s.fill(place(svg(arch), x, y), Y.bark, { angle: 1.57, len: Infinity });
      for (const [y, a, b] of [
        [4.2, -17, 17],
        [-1.2, -17, 12],
        [-6.8, -13, 7],
      ])
        s.run(
          [
            [a, y],
            [b, y],
          ],
          Y.rice,
          { gap: 0, len: 2, width: 0.6 },
        );
      for (let x = -7; x < 2; x += 2.2) s.knot(x, -9.4, 0.6, Y.bark);
      round(s, (_, y) => y >= 10, pick(s, [Y.leaf, Y.paddy, Y.shoot]), 0.1);
      s.satin(svg('M-4 10 C-2 14 2 15 5 20')[0], (t) => 1.6 + t * 3, Y.husk);
      for (const [x, h] of [
        [-14, 8],
        [14.6, 9],
      ])
        s.leaf(x, 13, h, 2.8, -Math.PI / 2, Y.paddy, Y.forest);
    },
  },
};
