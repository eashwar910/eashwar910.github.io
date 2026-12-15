import { useMemo, useState } from 'react';
import { clothImage, madras } from '../cloth/plaid';
import { css, Y, type Yarn } from '../cloth/yarn';
import { projects, type Project } from '../content/projects';
import Cloth, { Out, Stitches } from '../site/Cloth';

// Rice Fallow Radar has its own section, so it is not repeated here.
const others = projects.filter((p) => p.id !== 'rice-fallow-radar');
const tags = [...new Set(others.flatMap((p) => p.tags))];

/** One yarn per tag. A project's check is woven from the yarns of its own tags. */
const YARN: Record<string, Yarn> = {
  Mobile: Y.coral,
  'Computer vision': Y.madder,
  Research: Y.turmeric,
  Coursework: Y.indigo,
  Security: Y.ink,
  LLM: Y.lotus,
  Algorithms: Y.paddy,
  Web: Y.sky,
  Games: Y.leaf,
};

function Bolt({ p }: { p: Project }) {
  const cloth = useMemo(
    () =>
      clothImage(
        madras(p.id, [...p.tags.map((t) => YARN[t] ?? Y.husk), ...(p.tags.length < 2 ? [Y.husk] : [])]),
      ),
    [p],
  );
  const links = p.links?.filter((l) => l.href) ?? [];
  return (
    <details className="bolt">
      <summary style={{ backgroundImage: cloth }}>
        <h3>{p.name}</h3>
        <i aria-hidden="true" />
      </summary>
      <div className="bolt-body">
        <div>
          <p className="lead">{p.summary}</p>
          {p.note && <p>{p.note}</p>}
          {p.points && (
            <ul className="points">
              {p.points.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="bolt-side">
          {(p.context || p.year) && (
            <p className="font-bold">{[p.context, p.year].filter(Boolean).join(', ')}</p>
          )}
          {p.award && <p className="font-bold text-madder">Award: {p.award}</p>}
          {p.dataset && <p>Data: {p.dataset}</p>}
          {p.stack && <Stitches items={p.stack} label="Stack" />}
          {links.length > 0 && (
            <p className="flex flex-wrap gap-3">
              {links.map((l) => (
                <Out key={l.href} href={l.href}>
                  {l.label}
                </Out>
              ))}
            </p>
          )}
        </div>
      </div>
    </details>
  );
}

export default function Projects() {
  const [tag, setTag] = useState<string | null>(null);
  const shown = tag ? others.filter((p) => p.tags.includes(tag)) : others;
  return (
    <Cloth id="projects" title="Things I've built" className="bg-rice">
      <div role="group" aria-label="Filter by tag" className="spools">
        {[null, ...tags].map((t) => (
          <button
            key={t ?? 'all'}
            type="button"
            aria-pressed={tag === t}
            onClick={() => setTag(t)}
            style={{ color: t ? css(YARN[t] ?? Y.husk) : css(Y.ink) }}
          >
            <i aria-hidden="true" />
            <span>{t ?? 'All'}</span>
          </button>
        ))}
      </div>
      <div className="bolts">
        {shown.map((p) => (
          <Bolt key={p.id} p={p} />
        ))}
      </div>
    </Cloth>
  );
}
