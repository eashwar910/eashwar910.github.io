import type { Section } from '../content/landmarks';

/** Page order. Each id is also the section's anchor (#timeline). */
export const SECTIONS: Section[] = [
  'timeline',
  'rice-fallow',
  'projects',
  'about',
  'skills',
  'contact',
  'lab',
];

export const LABELS: Record<Section, string> = {
  timeline: 'Timeline',
  'rice-fallow': 'Final-year project',
  projects: 'Projects',
  about: 'About',
  skills: 'Skills and awards',
  contact: 'Contact',
  lab: 'Lab',
};
