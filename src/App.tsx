import { useCallback, useState, useSyncExternalStore } from 'react';
import { profile } from './content/profile';
import About from './sections/About';
import Contact from './sections/Contact';
import Lab from './sections/Lab';
import Projects from './sections/Projects';
import RiceFallow from './sections/RiceFallow';
import Skills from './sections/Skills';
import Timeline from './sections/Timeline';
import Landmarks from './site/Landmarks';
import Nav from './site/Nav';
import StillStory from './story/StillStory';
import Story from './story/Story';

const query = '(prefers-reduced-motion: reduce)';
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(query);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

/** One long cloth: the story first, then the portfolio. Everything is an ordinary anchor on this page. */
export default function App() {
  const reduced = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => true,
  );
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);
  return (
    <>
      <Nav />
      <main>
        <h1 className="sr-only">{profile.name}</h1>
        {reduced || failed ? <StillStory /> : <Story onFail={onFail} />}
        <Landmarks />
        <Timeline />
        <RiceFallow />
        <Projects />
        <About />
        <Skills />
        <Contact />
        <Lab />
      </main>
      <footer className="cloth bg-ink text-rice">
        <div className="cloth-inner">
          <a href="#story" className="tack">
            Replay the descent
          </a>
        </div>
      </footer>
    </>
  );
}
