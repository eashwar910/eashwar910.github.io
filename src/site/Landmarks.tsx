import { landmarkFor } from '../content/landmarks';
import { LABELS, SECTIONS } from './sections';
import Stitched from './Stitched';

/** Contents page: seven souvenir patches, one per section. */
export default function Landmarks() {
  return (
    <section id="explore" aria-labelledby="explore-title" className="cloth landmarks bg-lotus">
      <div className="cloth-inner">
        <h2 id="explore-title" className="landmarks-title">
          Find the landmarks.
        </h2>
        <p className="landmarks-note">Each landmark holds one part of my story and work.</p>
        <ul className="patches">
          {SECTIONS.map((s) => {
            const l = landmarkFor(s);
            return (
              <li key={s}>
                <a href={`#${s}`}>
                  <Stitched piece={{ badge: s }} className="aspect-square w-full" />
                  <strong>{LABELS[s]}</strong>
                  {!l.label.startsWith(LABELS[s]) && <span>{l.label}</span>}
                  <small>{l.name}</small>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
