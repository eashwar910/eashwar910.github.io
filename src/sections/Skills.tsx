import type { CSSProperties } from 'react';
import { css, Y, type Yarn } from '../cloth/yarn';
import { awards, skillGroups } from '../content/skills';
import Cloth from '../site/Cloth';

/** Each group is one dye, light to dark, like a thread maker's shade card. The shade is order, not a rating. */
const DYES: [Yarn, Yarn][] = [
  [Y.straw, Y.madder],
  [Y.mist, Y.indigo],
  [Y.shoot, Y.forest],
  [Y.petal, Y.wine],
  [Y.straw, Y.soil],
  [Y.mist, Y.paddy],
];

export default function Skills() {
  return (
    <Cloth id="skills" title="What I work with" className="bg-turmeric">
      <div className="shades">
        {skillGroups.map((g, n) => {
          const [a, b] = DYES[n % DYES.length];
          return (
            <section key={g.group} aria-label={g.group}>
              <h3>{g.group}</h3>
              <ul>
                {g.items.map((item, i) => (
                  <li
                    key={item}
                    style={
                      {
                        '--yarn': `color-mix(in oklch, ${css(b)} ${Math.round(((i + 0.5) / g.items.length) * 100)}%, ${css(a)})`,
                      } as CSSProperties
                    }
                  >
                    <i aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <section aria-label="Awards" className="awards">
        <h3>Awards</h3>
        <ul>
          {awards.map((a) => (
            <li key={a}>
              <svg viewBox="-50 -50 100 130" aria-hidden="true">
                <path
                  d="M-20 22 L-30 76 L-14 66 L-2 78 L4 24 Z M20 22 L30 76 L14 66 L2 78 L-4 24 Z"
                  fill="rgb(var(--wine))"
                />
                {Array.from({ length: 24 }, (_, i) => (
                  <path
                    key={i}
                    d="M0 0 L-6.4 -44 L0 -47 L6.4 -44 Z"
                    transform={`rotate(${i * 15})`}
                    fill={`rgb(var(--${i % 2 ? 'madder' : 'coral'}))`}
                  />
                ))}
                <circle r="27" fill="rgb(var(--rice))" />
                <circle
                  r="22"
                  fill="none"
                  stroke="rgb(var(--madder))"
                  strokeWidth="2.4"
                  strokeDasharray="5 3.6"
                />
              </svg>
              <p>{a}</p>
            </li>
          ))}
        </ul>
      </section>
    </Cloth>
  );
}
