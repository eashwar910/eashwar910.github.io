import type { Chapter } from '../content/story';

/** A chapter's caption, as a woven label sewn to the map. `bare` sets the opening lines straight on the cloth. */
export default function Label({
  chapter,
  active = true,
  bare,
  last,
}: {
  chapter: Chapter;
  active?: boolean;
  bare?: boolean;
  last?: boolean;
}) {
  return (
    <div className={`${bare ? 'opening' : 'woven'} ${active ? 'pointer-events-auto' : ''}`}>
      {!bare && <h2 className="woven-title">{chapter.title}</h2>}
      {chapter.lines.map((line, i) => (
        <p key={line} className={i === 0 ? 'woven-lead' : 'woven-line'}>
          {line}
        </p>
      ))}
      {last && (
        <a href="#explore" className="stitched-button mt-5" tabIndex={active ? 0 : -1}>
          Dive deeper
        </a>
      )}
    </div>
  );
}
