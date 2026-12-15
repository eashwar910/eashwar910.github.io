import type { ReactNode } from 'react';

/** Every game carries a plain-language label saying it is a playful demo. */
export const DemoLabel = ({ children }: { children: ReactNode }) => (
  <p className="border-2 border-dashed border-rice/50 px-4 py-2.5">
    <strong>Playful demo.</strong> {children}
  </p>
);

export const Stat = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="stat">
    <div>{label}</div>
    <strong>{value}</strong>
  </div>
);
