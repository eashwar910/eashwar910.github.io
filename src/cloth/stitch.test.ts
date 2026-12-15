import { describe, expect, it } from 'vitest';
import { rect, Sampler, STRIDE } from './stitch';
import { Y } from './yarn';

describe('Sampler', () => {
  it('fills a shape without sewing outside it', () => {
    const s = new Sampler(0.5);
    s.fill([rect(-5, -3, 10, 6)], Y.madder, { angle: 0.4, len: 2 });
    const f = s.pack();
    expect(s.count).toBeGreaterThan(40);
    for (let i = 0; i < f.length; i += STRIDE) {
      for (const x of [f[i], f[i + 2]]) expect(Math.abs(x)).toBeLessThan(5.3);
      for (const y of [f[i + 1], f[i + 3]]) expect(Math.abs(y)).toBeLessThan(3.3);
    }
  });

  it('leaves holes open (even-odd)', () => {
    const s = new Sampler(0.4);
    s.fill([rect(-6, -6, 12, 12), rect(-3, -3, 6, 6)], Y.madder, { angle: 0, len: 1 });
    const f = s.pack();
    const middle = [];
    for (let i = 0; i < f.length; i += STRIDE)
      if (Math.abs((f[i] + f[i + 2]) / 2) < 2 && Math.abs(f[i + 1]) < 2) middle.push(i);
    expect(middle).toEqual([]);
  });

  it('packs the yarn colour as r, g, b bytes', () => {
    const s = new Sampler(1);
    s.stitch([0, 0], [1, 0], Y.madder);
    const b = new Uint8Array(s.pack().buffer, 5 * 4, 3);
    expect([...b]).toEqual([201, 54, 44]);
  });
});
