import { mulberry32 } from '../lab/rng';
import { css, Y, type Yarn } from './yarn';

/** Colours across one repeat of a cloth: warp runs down, weft runs across. */
export interface Sett {
  warp: Yarn[];
  weft: Yarn[];
}

export const plain = (warp: Yarn, weft = warp): Sett => ({ warp: [warp], weft: [weft] });

/** A Madras check woven from the given yarns. The same name always gives the same cloth. */
export function madras(name: string, yarns: Yarn[], threads = 64): Sett {
  let seed = 2166136261;
  for (const ch of name) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  const rnd = mulberry32(seed);
  const side = (shift: number) => {
    const out: Yarn[] = [];
    for (let i = shift; out.length < threads; i++) {
      const main = yarns[i % yarns.length];
      const band = 8 + Math.floor(rnd() * 11);
      out.push(...Array<Yarn>(band).fill(main));
      // Pinstripes between the bands, as madras has.
      for (let k = 1 + Math.floor(rnd() * 3); k--; )
        out.push(...Array<Yarn>(2).fill(rnd() < 0.5 ? Y.rice : Y.ink), ...Array<Yarn>(2).fill(main));
    }
    return out.slice(0, threads);
  };
  return { warp: side(0), weft: side(1) };
}

/** The cloth as a repeating image for CSS, woven thread by thread so colours mix where they cross. */
export function clothImage({ warp, weft }: Sett, thread = 3): string {
  const c = document.createElement('canvas');
  c.width = warp.length * thread;
  c.height = weft.length * thread;
  const g = c.getContext('2d')!;
  for (let y = 0; y < weft.length; y++)
    for (let x = 0; x < warp.length; x++) {
      const over = (x + y) % 2 === 0;
      g.fillStyle = css(over ? warp[x] : weft[y]);
      g.fillRect(x * thread, y * thread, thread, thread);
      g.fillStyle = 'rgb(0 0 0 / 0.13)';
      if (over) g.fillRect((x + 1) * thread - 1, y * thread, 1, thread);
      else g.fillRect(x * thread, (y + 1) * thread - 1, thread, 1);
    }
  return `url(${c.toDataURL()})`;
}
