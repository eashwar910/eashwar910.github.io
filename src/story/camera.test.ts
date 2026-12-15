import { describe, expect, it } from 'vitest';
import { cameraAt, leg, sewnAt, viewOf } from './camera';

const LAST = 10;

describe('camera', () => {
  it('rests exactly on every chapter, on wide and tall screens', () => {
    for (const [w, h] of [
      [1440, 900],
      [390, 844],
    ])
      for (let c = 0; c <= LAST; c++) {
        const at = cameraAt(c, w, h);
        const want = viewOf(c, w, h);
        expect(at.x).toBeCloseTo(want.x, 3);
        expect(at.y).toBeCloseTo(want.y, 3);
        expect(at.ppu / want.ppu).toBeCloseTo(1, 4);
      }
  });

  it('moves without jumps and never loses the number', () => {
    let last = cameraAt(0, 1440, 900);
    for (let c = 0.005; c <= LAST; c += 0.005) {
      const v = cameraAt(c, 1440, 900);
      expect(Number.isFinite(v.x + v.y + v.ppu)).toBe(true);
      expect(Math.hypot(v.x - last.x, v.y - last.y) * Math.min(v.ppu, last.ppu)).toBeLessThan(200);
      last = v;
    }
  });

  it('stays on the last leg at and past the end, with every patch sewn when you reach it', () => {
    expect(leg(LAST)).toEqual({ from: LAST - 1, t: 1 });
    for (let i = 1; i <= LAST; i++) expect(sewnAt(i, i)).toBe(1);
    expect(sewnAt(3, 2)).toBe(0);
  });
});
