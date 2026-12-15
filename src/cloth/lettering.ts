import type { Sampler } from './stitch';
import type { Colour } from './stitch';

const FONT = '800 200px "Anek Latin Variable"';
export const lettersReady = () => document.fonts.load(FONT, 'Eashwar');

/** Satin-stitch lettering: every thread crosses the full stroke of the letter. (x, y) is the top left; returns the width. */
export function sewWord(
  s: Sampler,
  word: string,
  x: number,
  y: number,
  width: number,
  colour: Colour,
  thread = s.width,
): number {
  const c = document.createElement('canvas');
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.font = FONT;
  const m = g.measureText(word);
  const pad = 4;
  c.width = Math.ceil(m.width) + pad * 2;
  c.height = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + pad * 2;
  g.font = FONT;
  g.fillText(word, pad, m.actualBoundingBoxAscent + pad);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  const k = width / c.width;
  const ink = (a: number, b: number) => {
    const i = Math.floor((a - x) / k);
    const j = Math.floor((b - y) / k);
    return i >= 0 && j >= 0 && i < c.width && j < c.height && px[(j * c.width + i) * 4 + 3] > 110;
  };
  s.fillWhere(ink, [x, y, x + width, y + c.height * k], colour, {
    angle: -0.42,
    len: Infinity,
    width: thread,
    gap: 0.8,
    step: k,
  });
  return c.height * k;
}
