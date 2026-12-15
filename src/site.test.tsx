import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { landmarks } from './content/landmarks';
import { profile } from './content/profile';
import { projects } from './content/projects';
import { awards, skillGroups } from './content/skills';
import { chapters } from './content/story';
import { timeline } from './content/timeline';
import App from './App';
import { scenes } from './cloth/scenes';
import { LABELS, SECTIONS } from './site/sections';

// Node has no canvas. Outside a browser App renders the still story, so every word is in the markup.
vi.mock('./cloth/plaid', async (original) => ({
  ...(await original<typeof import('./cloth/plaid')>()),
  clothImage: () => 'none',
}));

const text = renderToStaticMarkup(<App />)
  .replace(/<wbr\/>|<!-- -->/g, '')
  .replace(/&#x27;/g, "'")
  .replace(/&amp;/g, '&');

/** Every string a reader should see, wherever it sits in the content files. */
const copy = (value: unknown, key = ''): string[] =>
  ['id', 'tags', 'href', 'kind'].includes(key)
    ? []
    : typeof value === 'string'
      ? [value]
      : value && typeof value === 'object'
        ? Object.entries(value).flatMap(([k, v]) => copy(v, Array.isArray(value) ? key : k))
        : [];

describe('the page', () => {
  it('carries every word of the content files', () => {
    const missing = copy({
      chapters: chapters.map(({ title, lines }) => ({ title, lines })),
      profile,
      projects,
      skillGroups,
      awards,
      timeline,
    }).filter((s) => s && !text.includes(s));
    expect(missing).toEqual([]);
  });

  it('has one h1, and an anchor for every chapter and section the navigation links to', () => {
    expect(text.match(/<h1/g)).toHaveLength(1);
    for (const id of [...chapters.map((c) => c.id), ...SECTIONS, 'explore', 'story'])
      expect(text).toContain(`id="${id}"`);
    for (const s of SECTIONS) expect(text).toContain(LABELS[s]);
    expect(landmarks).toHaveLength(SECTIONS.length);
  });

  it('has a patch for every chapter after the first, in story order', () => {
    expect(scenes.map((s) => s.id)).toEqual(chapters.slice(1).map((c) => c.id));
  });

  it('shows no phone number, and no results for the final-year project', () => {
    expect(text.replace(/<[^>]+>/g, ' ')).not.toMatch(/\+?\d[\d\s().-]{8,}\d/);
    expect(text).toContain('No results yet');
  });
});
