import type { CSSProperties, ReactNode } from 'react';
import { landmarkFor, type Section } from '../content/landmarks';
import Stitched from './Stitched';

/** A length of cloth: one section of the page, headed by the landmark patch that leads to it. */
export default function Cloth({
  id,
  title,
  className = '',
  style,
  children,
}: {
  id: Section;
  title: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`cloth ${className}`} style={style}>
      <div className="cloth-inner">
        <header className="cloth-head">
          <figure>
            <Stitched piece={{ badge: id }} className="aspect-square w-full" />
            <figcaption>{landmarkFor(id).name}</figcaption>
          </figure>
          <h2 id={`${id}-title`}>{title}</h2>
        </header>
        {children}
      </div>
    </section>
  );
}

/** A plain list of short things, joined by a single stitch. */
export const Stitches = ({ items, label }: { items: string[]; label: string }) => (
  <ul className="stitches" aria-label={label}>
    {items.map((i) => (
      <li key={i}>{i}</li>
    ))}
  </ul>
);

export const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer noopener" className="tack">
    {children}
  </a>
);
