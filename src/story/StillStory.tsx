import { chapters } from '../content/story';
import { profile } from '../content/profile';
import Stitched from '../site/Stitched';
import Label from './Label';

/** Reduced motion, or no WebGL2: the same patches and captions as a page you simply read. */
export default function StillStory() {
  return (
    <section id="story" aria-label="Story" className="still">
      {chapters.map((c, i) => (
        <article key={c.id} id={c.id} aria-label={c.title}>
          <div>
            {i === 0 && <p className="still-name">{profile.name}</p>}
            <Label chapter={c} bare={i === 0} last={i === chapters.length - 1} />
          </div>
          <Stitched
            piece={i === 0 ? { map: true } : { scene: c.id }}
            className={i === 0 ? 'aspect-square' : 'aspect-[5/4]'}
          />
        </article>
      ))}
    </section>
  );
}
