import { timeline } from '../content/timeline';
import Cloth, { Out, Stitches } from '../site/Cloth';

/** A tape measure down the middle of the cloth, with the dates printed on it. */
export default function Timeline() {
  return (
    <Cloth id="timeline" title="The path so far" className="bg-indigo text-rice">
      <ol className="tape">
        {timeline.map((t) => (
          <li key={t.id}>
            <div className="tape-what">
              <h3>{t.title}</h3>
              {t.place && <p>{t.place}</p>}
            </div>
            <p className="tape-date">{t.date}</p>
            <div className="tape-more">
              <p>{t.summary}</p>
              <details>
                <summary>
                  <span className="when-shut">Show detail</span>
                  <span className="when-open">Hide detail</span>
                </summary>
                <p>{t.detail}</p>
                {t.skills && <Stitches items={t.skills} label="Skills" />}
                {t.repo && <Out href={t.repo}>GitHub repository</Out>}
              </details>
            </div>
          </li>
        ))}
      </ol>
    </Cloth>
  );
}
