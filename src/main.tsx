import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import App from './App.tsx';
import './index.css';

// Links shared before v4 look like #/projects or #/all/projects. The sections are plain anchors now.
if (location.hash.startsWith('#/'))
  history.replaceState(null, '', location.hash.replace(/^#\/(all\/?)?/, '#'));

const root = createRoot(document.getElementById('root')!);
flushSync(() =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
// The target did not exist when the browser first looked for it.
if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
