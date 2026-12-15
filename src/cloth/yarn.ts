/** Every colour on the site is one of these dyed yarns. CSS gets the main ones as variables in index.css. */
export const Y = {
  rice: 0xf5f7f1,
  husk: 0xd5dccb,
  turmeric: 0xf4b223,
  straw: 0xf9d872,
  ochre: 0xd98a1c,
  madder: 0xc9362c,
  wine: 0x8c1d33,
  coral: 0xee6c48,
  lotus: 0xec8fac,
  petal: 0xf7c8d3,
  indigo: 0x24367f,
  ink: 0x141d4d,
  sky: 0x6f97dc,
  mist: 0xb7cff2,
  paddy: 0x2f8650,
  leaf: 0x7cb948,
  shoot: 0xc2d857,
  forest: 0x1b5540,
  soil: 0x7c4a2c,
  bark: 0x4b2b1e,
} as const;

export type Yarn = number;

export const css = (y: Yarn) => `#${y.toString(16).padStart(6, '0')}`;
