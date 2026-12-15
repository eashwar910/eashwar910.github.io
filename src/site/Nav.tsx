import { useEffect, useState } from 'react';
import { chapters } from '../content/story';
import { profile } from '../content/profile';
import { scenes } from '../cloth/scenes';
import { css, Y } from '../cloth/yarn';
import { LABELS, SECTIONS } from './sections';

const SECTION_YARN = [Y.indigo, Y.husk, Y.rice, Y.paddy, Y.turmeric, Y.madder, Y.forest];

/** Colour dots along the selvedge, the way printed cloth carries its registration dots: the story first, then the sections. */
const DOTS = [
  ...chapters.map((c, i) => ({
    id: c.id,
    label: c.title,
    yarn: i ? scenes[i - 1].cloth.warp[0] : Y.turmeric,
  })),
  ...SECTIONS.map((s, i) => ({ id: s as string, label: LABELS[s], yarn: SECTION_YARN[i] })),
];

export default function Nav() {
  const [here, setHere] = useState<string>(chapters[0].id);
  const [below, setBelow] = useState(false);
  const [reading, setReading] = useState(false); // scrolling down the portfolio: small screens tuck the tags away

  useEffect(() => {
    let raf = 0;
    let lastY = window.scrollY;
    const look = () => {
      raf = 0;
      const middle = window.innerHeight / 2;
      const passed = DOTS.filter(
        (d) => (document.getElementById(d.id)?.getBoundingClientRect().top ?? Infinity) <= middle,
      );
      setHere(passed[passed.length - 1]?.id ?? chapters[0].id);
      const inPortfolio =
        (document.getElementById('explore')?.getBoundingClientRect().top ?? Infinity) <= middle;
      setBelow(inPortfolio);
      setReading(inPortfolio && window.scrollY > lastY);
      lastY = window.scrollY;
    };
    const onScroll = () => (raf ||= requestAnimationFrame(look));
    look();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <>
      <header className="tags" data-reading={reading}>
        <a href="#story" className="tag" data-away={here === chapters[0].id}>
          {profile.name}
        </a>
        <a href="#explore" className="tag">
          {below ? 'Explore landmarks' : 'Skip to explore'}
        </a>
      </header>
      <nav aria-label="Page" className="selvedge">
        {DOTS.map((d) => (
          <a
            key={d.id}
            href={`#${d.id}`}
            aria-current={here === d.id ? 'location' : undefined}
            style={{ color: css(d.yarn) }}
          >
            <i aria-hidden="true" />
            <span>{d.label}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
