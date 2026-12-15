import { projects } from '../content/projects';
import Cloth, { Out, Stitches } from '../site/Cloth';

const rfr = projects.find((p) => p.id === 'rice-fallow-radar')!;

/** The unfinished piece: bare cloth with the fields marked out and nothing sewn in them yet. */
export default function RiceFallow() {
  return (
    <Cloth id="rice-fallow" title={rfr.name} className="bg-husk">
      <div className="fallow">
        <div>
          <p className="lead">{rfr.summary}</p>
          <p className="fallow-note">{rfr.note}</p>
          <Stitches items={rfr.stack!} label="Stack" />
          <p className="mt-6">
            {rfr.links!.map((l) => (
              <Out key={l.href} href={l.href}>
                {l.label}
              </Out>
            ))}
          </p>
        </div>
        <ul className="parcels">
          {rfr.points!.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    </Cloth>
  );
}
