import { hex, rgb } from './pixel.mjs';

// Ramps are dark -> light (4 steps). Summer is the authored base palette.
export const base = {
  grass: ['#2f7a2c', '#4fae34', '#7fd042', '#b6ea66'],
  tall: ['#1d5a26', '#2f8a30', '#4fb03a', '#8ad656'],
  sand: ['#cfa468', '#ead09a', '#f6e4b6', '#fff8e2'],
  dirt: ['#b88440', '#dcb05e', '#f2d47e', '#fff0b4'],
  lagoon: ['#1592b4', '#22b8d0', '#6ee0e6', '#e2fffa'],
  ocean: ['#1a4aa8', '#2a6ad2', '#5a9cec', '#d0e8ff'],
  reef: ['#c2506a', '#e8826a', '#f2c25b', '#9b5fc0'],
  cliff: ['#3a2a2c', '#5d4038', '#87614a', '#b38d69'],
  basalt: ['#25242c', '#403f4a', '#62616e', '#9594a1'],
  leaf: ['#1c4a2a', '#2e7a37', '#4ea845', '#92d85c'],
  palm: ['#1e5a2f', '#2f8a3b', '#5bbf49', '#a7e46e'],
  trunk: ['#4a2e1e', '#6f4a2e', '#9b6d42', '#c69562'],
  cane: ['#4f7a2a', '#79a83a', '#a9d05a', '#dcef9a'],
  tea: ['#163f2a', '#23633a', '#3a8a4a', '#6cb565'],
  wood: ['#4b2c1c', '#77482a', '#a26a3c', '#cf9a5e'],
  stone: ['#556074', '#8a94a8', '#b6becd', '#e2e7ef'],
  flame: ['#8e1c1c', '#d23a26', '#f2683a', '#ffb25a'],
  pink: ['#8a2458', '#c8407e', '#ee74a8', '#ffb6d2'],
  roofRed: ['#6e1c1c', '#a82c26', '#d4463a', '#f07a5e'],
  roofTeal: ['#1e4c5c', '#2e7488', '#46a0b0', '#86d0d4'],
  roofGrey: ['#3c4250', '#5c6474', '#8690a0', '#b8c0cc'],
  white: ['#8c90a8', '#c4c8d8', '#eceef4', '#ffffff'],
  wallYellow: ['#9a6a28', '#d8a640', '#f2cc66', '#ffe9a4'],
  wallBlue: ['#3c5c8c', '#5a86c0', '#86b0e0', '#c4dcf6'],
  wallPink: ['#a04a6a', '#d47896', '#f2a6bc', '#ffd6e2'],
  wallMint: ['#3e7a6a', '#5eaa90', '#8ad2b6', '#c6f0e0'],
  shutterBlue: ['#1c3466', '#2c56a0', '#4a7ed0', '#86b2f0'],
  shutterGreen: ['#1c4a34', '#2c7a50', '#4aa872', '#86d6a2'],
  metal: ['#2a2e38', '#4a5060', '#7a8294', '#c0c8d6'],
  busBlue: ['#173a7a', '#2457b0', '#3b7ee0', '#8cbaf8'],
  busRed: ['#6a1420', '#a8202e', '#dc3a44', '#ff8a8a'],
  foam: '#ffffff',
  ink: '#120c1c',
};

function hsl(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}
function toHsl(c) {
  let [r, g, b] = rgb(c).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
export function adjust(c, { h = 0, s = 1, l = 1 }) {
  const [H, S, L] = toHsl(c);
  return hex(hsl((H + h + 360) % 360, Math.min(1, S * s), Math.min(1, L * l)));
}

const VEG = ['grass', 'tall', 'leaf', 'palm', 'cane', 'tea'];
function shift(pal, keys, opts) {
  for (const k of keys) pal[k] = pal[k].map((c) => adjust(c, opts));
}

/**
 * Seasons follow Mauritius Meteorological Services: humid summer (Nov-Apr),
 * cooler dry winter (Jun-Sep) and short transitions; cyclone weather is a summer state.
 */
export const seasons = {
  summer: (p) => p,
  winter: (p) => {
    shift(p, VEG, { h: -22, s: 0.72, l: 1.04 });
    shift(p, ['lagoon', 'ocean'], { s: 0.85, l: 0.95 });
    p.flame = p.flame.map((c) => adjust(c, { h: 12, s: 0.5, l: 1.05 }));
    return p;
  },
  transition: (p) => {
    shift(p, VEG, { h: -9, s: 0.88 });
    p.flame = p.flame.map((c) => adjust(c, { h: 6, s: 0.8 }));
    return p;
  },
  cyclone: (p) => {
    for (const k of Object.keys(p)) if (Array.isArray(p[k])) p[k] = p[k].map((c) => adjust(c, { s: 0.6, l: 0.78 }));
    shift(p, ['lagoon', 'ocean'], { h: 12, s: 0.7 });
    return p;
  },
};

/** Biome tint applied on top of a season (district identity). */
export const biomes = {
  coast: (p) => p,
  farm: (p) => {
    shift(p, ['grass'], { h: -6, s: 0.95, l: 1.04 });
    return p;
  },
  river: (p) => {
    shift(p, ['grass', 'tall', 'leaf'], { h: 6, s: 1.05 });
    shift(p, ['lagoon'], { h: -8, s: 0.85, l: 0.92 });
    return p;
  },
  forest: (p) => {
    shift(p, ['grass', 'tall', 'leaf', 'palm'], { h: 10, l: 0.8 });
    return p;
  },
  hills: (p) => {
    shift(p, ['grass', 'tall', 'leaf'], { h: 8, l: 0.86 });
    p.dirt = ['#5e2418', '#86382a', '#ad5638', '#d2845c'];
    return p;
  },
  market: (p) => {
    shift(p, ['grass'], { s: 0.85 });
    return p;
  },
  harbour: (p) => {
    shift(p, ['grass'], { s: 0.9, l: 0.97 });
    shift(p, ['ocean'], { h: 6, l: 0.92 });
    return p;
  },
};

export function palette(season = 'summer', biome = 'coast') {
  if (!seasons[season] || !biomes[biome]) throw new Error(`Unknown palette ${biome}/${season}`);
  const p = structuredClone(base);
  return biomes[biome](seasons[season](p));
}
