// Labelled front-facing contact sheet of every character, plus structural distinctness and bounds checks.
// Usage: node tools/art/cast-sheet.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePng } from './png.mjs';
import { Img } from './pixel.mjs';
import { characterFrames, PLAYER, CAST } from './characters.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const G = 'A .#.#.####.##.## B ##.#.###.#.##. C .###..#..#...## D ##.#.##.##.##. E ####..##.#..### F ####..##.#..#.. G .###..#.##.#.## H #.##.#####.##.# I ###.#..#..#.### J ..#..#..##.#.#. K #.##.###.#.##.# L #..#..#..#..### M #.#####.##.##.# N ##.#.##.##.##.# O .#.#.##.##.#.#. P ##.#.###.#..#.. Q .#.#.##.###..## R ##.#.###.#.##.# S .###...#...###. T ###.#..#..#..#. U #.##.##.##.#### V #.##.##.##.#.#. W #.##.#######.#. X #.##.#.#.#.##.# Y #.##.#.#..#..#. Z ###..#.#.#..### 0 ####.##.##.#### 1 .#.##..#..#.### 2 ##...#.#.#..### 3 ##...#.#...###. 4 #.##.####..#..# 5 ####..##...###. 6 .###..####.#### 7 ###..#.#..#..#. 8 ####.#####.#### 9 ####.####..###. - ......###...... . .............#. / ..#..#.#.#..#.. + ....#.###.#....'.split(' ');
const FONT = {};
for (let i = 0; i < G.length; i += 2) FONT[G[i]] = G[i + 1];
FONT[' '] = '.'.repeat(15);

function text(img, str, x, y, scale, color) {
  [...str.toUpperCase()].forEach((ch, i) => {
    const g = FONT[ch] ?? FONT[' '];
    for (let k = 0; k < 15; k++) if (g[k] === '#') img.rect(x + (i * 4 + (k % 3)) * scale, y + Math.floor(k / 3) * scale, scale, scale, color);
  });
}

const SCALE = 4, CW = 84, CH = 24 * SCALE + 26, HEAD = 14;
const BG = { original: '#d8f4a0', coast: '#c8eef8', farm: '#f4ecb0', river: '#c4ecd8', forest: '#bfe0a8', hills: '#e4dcf4', market: '#f8d8c4', harbour: '#d0dcf4' };
// Greeting-based captions for the six extra residents in each district, keyed by sprite.
const captions = {
  34: 'grandparent', 35: 'dog owner', 36: 'resident', 37: 'visitor', 38: 'student', 39: 'walker',
  46: 'former mill worker', 47: 'student', 48: 'bus traveller', 49: 'cyclist', 50: 'grandparent', 51: 'football player',
  58: 'resident', 59: 'student', 60: 'resident', 61: 'walker', 62: 'grandparent', 63: 'runner',
  70: 'resident', 71: 'student', 72: 'hiker', 73: 'walker', 74: 'picnicker', 75: 'flute player',
  82: 'retiree', 83: 'student', 84: 'concertgoer', 85: 'bus traveller', 86: 'resident', 87: 'concertgoer',
  94: 'former stallholder', 95: 'student', 96: 'parent', 97: 'bus traveller', 98: 'regular customer', 99: 'shopper',
  106: 'former keyholder', 107: 'student', 108: 'resident', 109: 'traveller', 110: 'dancer', 111: 'singer',
};
const entries = [{ ...PLAYER, idx: 'P', group: 'original' }, ...CAST.map((c, i) => ({ ...c, idx: String(i) }))];
const sections = [];
for (const e of entries) {
  let s = sections.at(-1);
  if (!s || s.group !== e.group) sections.push((s = { group: e.group, items: [] }));
  s.items.push(e);
}
const rowsOf = (s) => Math.ceil(s.items.length / 12);
const W = 12 * CW + 8, H = sections.reduce((h, s) => h + HEAD + rowsOf(s) * CH, 8);
const img = new Img(W, H);
img.rect(0, 0, W, H, '#fbf8ee');
let y = 4;
const problems = [];
const sem = [];
for (const s of sections) {
  text(img, `${s.group} ${s.group === 'original' ? 'player + 0-27' : ''}`, 6, y + 3, 2, '#3a1838');
  y += HEAD;
  s.items.forEach((e, i) => {
    const cx = 4 + (i % 12) * CW, cy = y + Math.floor(i / 12) * CH;
    img.rect(cx, cy, CW - 4, CH - 4, BG[s.group]);
    for (let k = 0; k < 4; k++) img.rect(cx + 6 + k * 12, cy + 2, 6, 6, '#ffffff');
    const frames = characterFrames(e);
    const f = frames[0];
    // shadow
    img.rect(cx + 10 + 3 * SCALE, cy + 2 + 22 * SCALE, 10 * SCALE, SCALE, '#9ab878');
    for (let py = 0; py < 24; py++) for (let px = 0; px < 16; px++) {
      const c = f.get(px, py);
      if (c) img.rect(cx + 10 + px * SCALE, cy + 2 + py * SCALE, SCALE, SCALE, c);
    }
    text(img, `${e.idx} ${e.n}`.slice(0, 19), cx + 3, cy + 24 * SCALE + 4, 1, '#3a1838');
    text(img, (captions[e.idx] ?? e.role).slice(0, 19), cx + 3, cy + 24 * SCALE + 12, 1, '#7a4a6a');
    characterFrames(e, true).forEach((fr, k) => {
      for (let py = 0; py < 24; py++) for (const px of [0, 15]) if (fr.alpha(px, py) && !isOutline(fr, px, py)) problems.push(`${e.n} frame ${k} touches x=${px}`);
      for (let px = 0; px < 16; px++) if (fr.alpha(px, 0) && !isOutline(fr, px, 0)) problems.push(`${e.n} frame ${k} touches top`);
    });
    sem.push({ n: e.n, f: characterFrames(e, true)[0] });
  });
  y += rowsOf(s) * CH;
}
function isOutline() { return false; }

let minD = Infinity, minPair = '';
const near = [];
for (let a = 0; a < sem.length; a++) for (let b = a + 1; b < sem.length; b++) {
  let d = 0;
  for (let py = 0; py < 24; py++) for (let px = 0; px < 16; px++) if (sem[a].f.get(px, py) !== sem[b].f.get(px, py)) d++;
  if (d < minD) { minD = d; minPair = `${sem[a].n}/${sem[b].n}`; }
  if (d < 25) near.push(`${sem[a].n}/${sem[b].n}=${d}`);
}
const out = path.join(ROOT, 'tools/art/preview/cast.png');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, encodePng(img.w, img.h, img.d));
console.log(JSON.stringify({ characters: entries.length, npcs: CAST.length, minStructuralDiff: minD, minPair, near, edgeProblems: [...new Set(problems.map((p) => p.replace(/ frame \d+/, '')))] }));
