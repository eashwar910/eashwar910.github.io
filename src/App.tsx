import { useCallback, useState, useSyncExternalStore } from 'react';
import Story from './story/Story';

const query = '(prefers-reduced-motion: reduce)';
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(query);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

export default function App() {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);
  return <>{!(reduced || failed) && <Story onFail={onFail} />}</>;
}
