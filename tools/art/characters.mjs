// Layered chibi character painter. Each cast member is an individually authored spec (see cast.mjs).
// Frame 16x24, anchor [8,22]. Rows: down, up, left, right x 3 frames (stand, step A, step B).
import { Img, mix } from './pixel.mjs';
import { PLAYER, CAST } from './cast.mjs';

const INK = '#3a1838';
const LIGHT = '#fff4d8';
const MOUTH = '#a8323a';
// Head span per row (13 rows, 14 px wide at its widest).
const HR = [[4, 11], [3, 12], [2, 13], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [2, 13], [3, 12], [4, 11]];
const AGES = { child: { ht: 5, ll: 1 }, teen: { ht: 3, ll: 2 }, adult: { ht: 2, ll: 2 }, elder: { ht: 3, ll: 2 } };
const WIDTH = { slim: [5, 10], mid: [4, 11], broad: [3, 12] };
const SIDE_W = { slim: [6, 10], mid: [5, 10], broad: [4, 11] };
const SEM = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#800000', '#008000', '#000080', '#808000', '#800080', '#008080', '#c0c0c0', '#404040', '#ff8000', '#0080ff'];
const PARTS = ['skin', 'hair', 'eye', 'top', 'top2', 'bot', 'shoe', 'hat', 'hat2', 'prop', 'prop2', 'acc', 'mouth', 'ink', 'white', 'apron'];

const ramp = (c, sem, part) => {
  if (sem) { const s = SEM[PARTS.indexOf(part)]; return { b: s, d: s, l: s, dd: s }; }
  return { b: c, d: mix(c, INK, 0.3), dd: mix(c, INK, 0.55), l: mix(c, LIGHT, 0.35) };
};

function palette(s, sem) {
  const r = (part, c) => ramp(c || '#888888', sem, part);
  return {
    skin: r('skin', s.skin), hair: r('hair', s.hair?.[1]), eye: r('eye', s.eyeColor ?? '#2a1a20'), top: r('top', s.top[1]),
    top2: r('top2', s.top[2] || mix(s.top[1], LIGHT, 0.6)), bot: r('bot', s.bot[1]), shoe: r('shoe', s.shoe?.[1] ?? '#5a3a2a'),
    hat: r('hat', s.hat?.[1] || undefined), hat2: r('hat2', s.hat?.[2] || '#e84a4a'), prop: r('prop', s.prop?.[1] ?? '#b07a3e'),
    prop2: r('prop2', s.prop?.[2] ?? '#e8d8b0'), acc: r('acc', s.acc ?? '#f2c84a'), mouth: r('mouth', MOUTH), ink: r('ink', '#24141c'),
    white: r('white', '#fffaf0'), apron: r('apron', s.apron ?? '#fff4e0'),
  };
}

class Pen {
  constructor() { this.img = new Img(16, 24); this.dy = 0; }
  px(x, y, c) { if (c) this.img.set(x, y + this.dy, c); }
  row(y, a, b, c) { for (let x = a; x <= b; x++) this.px(x, y, c); }
  has(x, y) { return this.img.alpha(x, y + this.dy) > 0; }
  tpl(rows, map, x0, y0, flip = false) {
    rows.forEach((r, y) => [...r].forEach((ch, i) => { const x = flip ? x0 + r.length - 1 - i : x0 + i; if (map[ch]) this.px(x, y0 + y, map[ch]); }));
  }
}

/* ---------------- hair ---------------- */
const span = (out, r, a, b) => { for (let x = a; x <= b; x++) out.push([x, r]); };
const cap = (out, n) => { for (let r = 0; r < n; r++) span(out, r, HR[r][0], HR[r][1]); };
const SHORT_SIDE = (o) => { span(o, 5, 1, 2); span(o, 5, 13, 14); span(o, 6, 1, 1); span(o, 6, 14, 14); };
const HAIR_DOWN = {
  crop: (o) => { cap(o, 5); SHORT_SIDE(o); o.push([5, 5], [6, 5], [9, 5]); },
  buzz: (o) => { cap(o, 4); span(o, 4, 1, 2); span(o, 4, 13, 14); },
  bald: (o) => { for (let r = 4; r <= 7; r++) o.push([1, r], [14, r]); o.push([2, 4], [13, 4]); },
  sidepart: (o) => { cap(o, 5); span(o, 5, 1, 9); span(o, 6, 1, 3); o.push([14, 5], [14, 6], [1, 7]); },
  spiky: (o) => { cap(o, 5); [3, 6, 9, 12].forEach((x) => o.push([x, -1])); span(o, 0, 3, 12); SHORT_SIDE(o); o.push([4, 5], [7, 5], [10, 5]); },
  swept: (o) => { span(o, -1, 6, 12); cap(o, 5); SHORT_SIDE(o); span(o, 5, 8, 12); },
  flattop: (o) => { span(o, -1, 3, 12); span(o, 0, 2, 13); cap(o, 5); SHORT_SIDE(o); },
  curly: (o) => { span(o, -1, 4, 11); span(o, 0, 2, 13); for (let r = 1; r <= 5; r++) span(o, r, 1, 14); for (let r = 6; r <= 8; r++) o.push([1, r], [14, r]); o.push([3, 6], [12, 6]); },
  afro: (o) => { span(o, -1, 3, 12); span(o, 0, 2, 13); for (let r = 1; r <= 5; r++) span(o, r, 1, 14); for (let r = 6; r <= 10; r++) o.push([1, r], [14, r]); o.push([2, 6], [13, 6]); },
  bob: (o) => { cap(o, 5); span(o, 5, 1, 14); for (let r = 6; r <= 11; r++) o.push([1, r], [2, r], [13, r], [14, r]); },
  long: (o) => { cap(o, 5); span(o, 5, 1, 6); span(o, 5, 9, 14); for (let r = 6; r <= 15; r++) o.push([1, r], [14, r]); for (let r = 6; r <= 9; r++) o.push([2, r], [13, r]); },
  wavy: (o) => { cap(o, 5); span(o, 5, 1, 10); for (let r = 6; r <= 14; r++) o.push([(r & 1) ? 1 : 2, r], [(r & 1) ? 14 : 13, r], [1, r], [14, r]); },
  pony: (o) => { cap(o, 5); SHORT_SIDE(o); o.push([4, 5], [8, 5], [11, 5]); for (let r = 1; r <= 2; r++) o.push([13, r]); for (let r = 10; r <= 14; r++) o.push([14, r], [13, r]); },
  bun: (o) => { cap(o, 5); SHORT_SIDE(o); o.push([6, 5], [10, 5]); span(o, -2, 6, 9); span(o, -1, 5, 10); },
  topknot: (o) => { cap(o, 4); span(o, 4, 1, 2); span(o, 4, 13, 14); span(o, -2, 7, 8); span(o, -1, 6, 9); },
  braids: (o) => { cap(o, 5); span(o, 5, 1, 6); span(o, 5, 9, 14); for (let r = 6; r <= 16; r++) o.push([1, r], [14, r]); },
  pigtails: (o) => { cap(o, 5); span(o, 5, 2, 6); span(o, 5, 9, 13); for (let r = -1; r <= 1; r++) o.push([1, r], [2, r], [13, r], [14, r]); o.push([2, 2], [13, 2]); },
  dreads: (o) => { cap(o, 5); span(o, 5, 1, 4); span(o, 5, 11, 14); for (let r = 6; r <= 14; r++) o.push([1, r], [2, r], [13, r], [14, r]); },
  mullet: (o) => { cap(o, 5); SHORT_SIDE(o); o.push([5, 5], [10, 5]); for (let r = 7; r <= 12; r++) o.push([1, r], [14, r]); },
};
const LONGISH = new Set(['long', 'wavy', 'braids', 'dreads', 'bob']);
const BACK_EXTRA = {
  long: (o) => { for (let r = 13; r <= 15; r++) span(o, r, 3, 12); },
  wavy: (o) => { for (let r = 13; r <= 14; r++) span(o, r, 3, 12); },
  dreads: (o) => { for (let r = 13; r <= 14; r++) span(o, r, 3, 12); },
  braids: (o) => { for (let r = 13; r <= 16; r++) o.push([5, r], [10, r]); },
  pony: (o) => { for (let r = 10; r <= 15; r++) o.push([7, r], [8, r]); },
  mullet: (o) => { span(o, 13, 4, 11); span(o, 14, 5, 10); },
};
function hairUp(style) {
  const o = [];
  if (style === 'bald') { for (let r = 4; r <= 9; r++) span(o, r, HR[r][0], HR[r][1]); return o; }
  const bottom = LONGISH.has(style) || style === 'mullet' ? 12 : 10;
  for (let r = 0; r <= bottom; r++) span(o, r, HR[r][0], HR[r][1]);
  const d = []; HAIR_DOWN[style]?.(d);
  for (const [x, r] of d) if (r < 0 || x < 1 || x > 14 || r > 12) o.push([x, r]);
  BACK_EXTRA[style]?.(o);
  return o;
}
function hairLeft(style) {
  const o = [];
  const back = (r0, r1, x0) => { for (let r = r0; r <= r1; r++) span(o, r, Math.max(x0, HR[Math.min(r, 12)][0]), r > 12 ? 12 : HR[r][1]); };
  if (style === 'bald') { back(4, 8, 11); return o; }
  if (style === 'buzz') { cap(o, 4); back(4, 8, 10); return o; }
  cap(o, 5);
  if (style === 'curly' || style === 'afro') { span(o, -1, 3, 12); span(o, 0, 2, 13); back(5, style === 'afro' ? 11 : 9, 8);  return o; }
  span(o, 5, 1, 4);
  back(5, 10, 9);
  const extra = {
    long: () => back(11, 15, 8), wavy: () => back(11, 14, 8), dreads: () => back(11, 14, 8), bob: () => back(11, 11, 8),
    mullet: () => back(11, 13, 9), braids: () => { for (let r = 11; r <= 16; r++) o.push([11, r]); },
    pony: () => { for (let r = 10; r <= 14; r++) o.push([13, r], [14, r]); }, pigtails: () => { for (let r = -1; r <= 1; r++) o.push([13, r], [14, r]); },
    bun: () => { span(o, -2, 9, 12); span(o, -1, 8, 13); }, topknot: () => { span(o, -2, 7, 8); span(o, -1, 6, 9); },
    spiky: () => [4, 7, 10, 13].forEach((x) => o.push([x, -1])), swept: () => span(o, -1, 2, 9), flattop: () => span(o, -1, 3, 12),
    sidepart: () => span(o, 6, 1, 2),
  };
  extra[style]?.();
  return o;
}
function paintHair(p, pts, R, ht, colorFor) {
  const set = new Set(pts.map(([x, r]) => `${x},${r}`));
  for (const [x, r] of pts) {
    let c = R.b;
    if (!set.has(`${x + 1},${r}`) || !set.has(`${x},${r + 1}`)) c = R.d;
    if (r >= 0 && r <= 2 && x >= 4 && x <= 6 && set.has(`${x},${r + 1}`)) c = R.l;
    if (r === -1 && x <= 7) c = R.l;
    p.px(x, ht + r, colorFor?.(x, r) ?? c);
  }
}

/* ---------------- face ---------------- */
function head(p, P, ht, dir) {
  for (let r = 0; r < 13; r++) {
    const [a, b] = HR[r];
    for (let x = a; x <= b; x++) p.px(x, ht + r, dir === 'left' ? (x === b || r === 12 ? P.skin.d : P.skin.b) : x === b || r === 12 || (x === a && r > 9) ? P.skin.d : P.skin.b);
  }
}
function faceDown(p, P, s, ht) {
  const f = s.face ?? '';
  const y = (r) => ht + r;
  const eye = (x, side) => {
    const st = s.eyes ?? 'big';
    if (st === 'big') { p.px(x, y(7), P.ink.b); p.px(x + 1, y(7), P.ink.b); p.px(x, y(8), P.ink.b); p.px(x + 1, y(8), P.eye.b); p.px(x, y(9), P.eye.b); p.px(x + 1, y(9), P.eye.b); p.px(side ? x : x, y(8), P.white.b); }
    else if (st === 'tall') { p.px(x + (side ? 0 : 1), y(7), P.ink.b); p.px(x + (side ? 0 : 1), y(8), P.white.b); p.px(x + (side ? 0 : 1), y(9), P.ink.b); }
    else if (st === 'dot') { p.px(x + (side ? 0 : 1), y(8), P.ink.b); p.px(x + (side ? 0 : 1), y(9), P.ink.b); }
    else if (st === 'happy') { p.px(x, y(9), P.ink.b); p.px(x + 1, y(8), P.ink.b); if (side) { p.px(x, y(8), P.ink.b); p.px(x + 1, y(9), P.ink.b); p.px(x + 1, y(8), null); } }
    else if (st === 'sleepy') { p.row(y(8), x, x + 1, P.skin.dd); p.px(x + (side ? 0 : 1), y(9), P.ink.b); }
    else if (st === 'lash') { p.px(x, y(7), P.ink.b); p.px(x + 1, y(7), P.ink.b); p.px(side ? x + 2 : x - 1, y(7), P.ink.b); p.px(x, y(8), P.white.b); p.px(x + 1, y(8), P.eye.b); p.px(x, y(9), P.eye.b); p.px(x + 1, y(9), P.ink.b); }
    else if (st === 'wink') { if (side) { p.row(y(9), x, x + 1, P.ink.b); } else { p.px(x, y(7), P.ink.b); p.px(x + 1, y(7), P.ink.b); p.px(x, y(8), P.white.b); p.px(x + 1, y(8), P.eye.b); p.row(y(9), x, x + 1, P.eye.b); } }
  };
  eye(3, false); eye(10, true);
  if (s.eyeLight) { p.px(3, y(8), P.white.b); p.px(11, y(8), P.white.b); }
  if (/brow/.test(f)) { p.row(y(6), 3, 5, P.hair.d); p.row(y(6), 10, 12, P.hair.d); }
  else if (!/nobrow/.test(f)) { p.row(y(6), 4, 5, P.hair.d); p.row(y(6), 10, 11, P.hair.d); }
  if (/blush/.test(f)) { p.px(2, y(10), '#f08a90'); p.px(3, y(10), '#f4a0a0'); p.px(12, y(10), '#f4a0a0'); p.px(13, y(10), '#f08a90'); }
  if (/freck/.test(f)) { p.px(3, y(10), P.skin.dd); p.px(5, y(10), P.skin.dd); p.px(10, y(10), P.skin.dd); p.px(12, y(10), P.skin.dd); }
  if (/wrink/.test(f)) { p.px(2, y(9), P.skin.d); p.px(13, y(9), P.skin.d); p.px(6, y(11), P.skin.d); p.px(9, y(11), P.skin.d); }
  p.px(7, y(10), P.skin.d);
  // mouth
  if (/open/.test(f)) { p.row(y(11), 7, 8, P.mouth.b); p.row(y(12), 7, 8, P.mouth.d); }
  else if (/grin/.test(f)) { p.px(6, y(11), P.mouth.d); p.row(y(11), 7, 8, P.white.b); p.px(9, y(11), P.mouth.d); }
  else if (/flat/.test(f)) p.row(y(11), 7, 8, P.mouth.d);
  else { p.px(6, y(10), P.mouth.d); p.row(y(11), 7, 8, P.mouth.b); p.px(9, y(10), P.mouth.d); }
  if (/mus/.test(f)) { p.row(y(10), 5, 10, P.hair.b); p.px(5, y(11), P.hair.d); p.px(10, y(11), P.hair.d); }
  if (/beard/.test(f)) { for (let r = 9; r <= 12; r++) { const [a, b] = HR[r]; p.row(y(r), a, b, r === 12 ? P.hair.d : P.hair.b); } p.row(y(13), 5, 10, P.hair.d); p.row(y(11), 7, 8, P.mouth.b); p.row(y(10), 5, 10, P.hair.d); }
  if (/goatee/.test(f)) { p.row(y(12), 6, 9, P.hair.b); p.row(y(13), 7, 8, P.hair.d); }
  if (/stub/.test(f)) for (const [x, r] of [[3, 11], [5, 12], [10, 12], [12, 11], [4, 10], [11, 10]]) p.px(x, y(r), P.skin.dd);
  if (/sun/.test(f)) { p.row(y(7), 2, 13, P.ink.b); p.row(y(8), 3, 6, P.ink.b); p.row(y(8), 9, 12, P.ink.b); p.px(3, y(7), '#8ad0ff'); p.px(10, y(7), '#8ad0ff'); }
  else if (/glass/.test(f)) { for (const x of [2, 9]) { p.row(y(6), x, x + 4, P.acc.d); p.px(x, y(7), P.acc.d); p.px(x + 4, y(7), P.acc.d); p.px(x, y(8), P.acc.d); p.px(x + 4, y(8), P.acc.d); p.row(y(9), x, x + 4, P.acc.d); } p.row(y(7), 7, 8, P.acc.d); }
  if (/ear/.test(f)) { p.px(1, y(10), P.acc.b); p.px(14, y(10), P.acc.b); p.px(1, y(11), P.acc.l); p.px(14, y(11), P.acc.l); }
  if (/bindi/.test(f)) p.px(7, y(6), '#d0303a');
  if (/mole/.test(f)) p.px(11, y(11), P.skin.dd);
}
function faceLeft(p, P, s, ht) {
  const f = s.face ?? '';
  const y = (r) => ht + r;
  const st = s.eyes ?? 'big';
  if (st === 'happy' || st === 'sleepy') { p.row(y(8), 3, 4, P.ink.b); p.px(3, y(9), st === 'sleepy' ? P.ink.b : null); }
  else if (st === 'dot') { p.px(3, y(8), P.ink.b); p.px(3, y(9), P.ink.b); }
  else { p.px(3, y(7), P.ink.b); p.px(4, y(7), P.ink.b); p.px(3, y(8), P.eye.b); p.px(4, y(8), P.white.b); p.px(3, y(9), P.eye.b); if (st === 'lash') p.px(2, y(7), P.ink.b); }
  if (!/nobrow/.test(f)) p.row(y(6), 3, 4, P.hair.d);
  p.px(1, y(9), P.skin.l);
  p.px(2, y(11), P.mouth.b); if (/open/.test(f)) p.px(2, y(12), P.mouth.d);
  p.px(8, y(8), P.skin.d); p.px(8, y(9), P.skin.d);
  if (/blush/.test(f)) p.px(5, y(10), '#f4a0a0');
  if (/freck/.test(f)) { p.px(4, y(10), P.skin.dd); p.px(6, y(10), P.skin.dd); }
  if (/mus/.test(f)) p.row(y(10), 1, 4, P.hair.b);
  if (/beard/.test(f)) { for (let r = 10; r <= 12; r++) p.row(y(r), HR[r][0], 9, P.hair.b); p.row(y(13), 4, 8, P.hair.d); p.px(2, y(11), P.mouth.b); }
  if (/goatee/.test(f)) { p.row(y(12), 3, 5, P.hair.b); p.px(4, y(13), P.hair.d); }
  if (/sun/.test(f)) { p.row(y(7), 1, 9, P.ink.b); p.row(y(8), 2, 5, P.ink.b); }
  else if (/glass/.test(f)) { p.row(y(6), 2, 5, P.acc.d); p.px(2, y(7), P.acc.d); p.px(5, y(7), P.acc.d); p.row(y(9), 2, 5, P.acc.d); p.row(y(7), 6, 8, P.acc.d); }
  if (/ear/.test(f)) { p.px(8, y(10), P.acc.b); p.px(8, y(11), P.acc.l); }
}

/* ---------------- hats ---------------- */
const HATS = {
  straw: { down: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 3, 12, '2'); h.r(2, 1, 14, 'l'); h.r(3, 1, 14, 'd'); h.weave(-1, 0); }, side: (h) => { h.r(-1, 5, 12, 'b'); h.r(0, 4, 13, 'b'); h.r(1, 4, 13, '2'); h.r(2, 1, 14, 'l'); h.r(3, 1, 14, 'd'); h.weave(-1, 0); } },
  sunhat: { down: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 3, 12, 'b'); h.r(2, 1, 14, 'l'); h.r(3, 1, 14, 'd'); h.p(10, 0, '2'); h.p(11, 1, '2'); h.p(10, 1, 'acc'); }, side: (h) => { h.r(-1, 5, 12, 'b'); h.r(0, 4, 13, 'b'); h.r(1, 4, 13, 'b'); h.r(2, 1, 14, 'l'); h.r(3, 1, 14, 'd'); h.p(12, 0, '2'); h.p(12, 1, 'acc'); } },
  cap: { down: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 2, 13, 'b'); h.r(2, 2, 13, 'b'); h.r(3, 2, 13, 'd'); h.r(4, 3, 12, '2'); h.p(7, 0, 'l'); h.p(8, 1, 'acc'); }, up: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 2, 13, 'b'); h.r(2, 2, 13, 'b'); h.r(3, 2, 13, 'd'); h.r(3, 6, 9, '2'); }, side: (h) => { h.r(-1, 5, 11, 'b'); h.r(0, 4, 12, 'b'); h.r(1, 3, 13, 'b'); h.r(2, 3, 13, 'b'); h.r(3, 3, 13, 'd'); h.r(3, 1, 3, '2'); } },
  bucket: { down: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 3, 12, 'b'); h.r(2, 3, 12, '2'); h.r(3, 1, 14, 'l'); h.r(4, 1, 14, 'd'); }, side: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 3, 12, 'b'); h.r(2, 3, 12, '2'); h.r(3, 1, 14, 'l'); h.r(4, 1, 14, 'd'); } },
  beanie: { down: (h) => { h.r(-2, 7, 8, '2'); h.r(-1, 4, 11, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 2, 13, 'b'); h.r(2, 2, 13, 'b'); h.r(3, 1, 14, '2'); h.r(4, 1, 14, 'd'); h.stripe(0, 2); }, side: (h) => { h.r(-2, 8, 9, '2'); h.r(-1, 4, 12, 'b'); h.r(0, 3, 13, 'b'); h.r(1, 2, 13, 'b'); h.r(2, 2, 14, 'b'); h.r(3, 1, 14, '2'); h.r(4, 2, 14, 'd'); h.stripe(0, 2); } },
  tignon: { down: (h) => { h.r(-2, 9, 11, '2'); h.r(-1, 4, 12, 'b'); h.r(0, 3, 13, 'b'); h.r(1, 2, 13, 'b'); h.r(2, 1, 14, 'b'); h.r(3, 1, 14, 'b'); h.r(4, 1, 14, 'd'); h.dots(-1, 4); }, side: (h) => { h.r(-2, 10, 12, '2'); h.r(-1, 4, 13, 'b'); h.r(0, 3, 14, 'b'); h.r(1, 2, 14, 'b'); h.r(2, 1, 14, 'b'); h.r(3, 1, 14, 'b'); h.r(4, 1, 14, 'd'); for (let r = 5; r <= 9; r++) h.r(r, 11, 14, 'b'); h.dots(-1, 4); h.dots(5, 9, 11, 14); } },
  hijab: { down: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 2, 13, 'b'); for (let r = 2; r <= 4; r++) h.r(r, 1, 14, 'b'); h.r(4, 3, 12, 'l'); for (let r = 5; r <= 13; r++) { h.r(r, 1, 2, 'b'); h.r(r, 13, 14, 'd'); } h.r(13, 3, 12, 'b'); h.r(14, 3, 12, 'd'); }, side: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 2, 13, 'b'); for (let r = 2; r <= 14; r++) h.r(r, r < 5 ? 1 : 7, 14, r === 14 ? 'd' : 'b'); h.r(4, 1, 6, 'l'); }, up: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 2, 13, 'b'); for (let r = 2; r <= 14; r++) h.r(r, 1, 14, r > 12 ? 'd' : 'b'); } },
  helmet: { down: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 2, 13, 'b'); h.r(1, 1, 14, 'b'); h.r(2, 1, 14, 'b'); h.r(3, 1, 14, 'd'); h.r(0, 7, 8, '2'); h.r(1, 4, 4, '2'); h.r(1, 11, 11, '2'); h.p(4, -1, 'l'); h.p(5, -1, 'l'); }, side: (h) => { h.r(-1, 3, 11, 'b'); h.r(0, 2, 13, 'b'); h.r(1, 1, 14, 'b'); h.r(2, 1, 14, 'b'); h.r(3, 1, 14, 'd'); h.r(0, 5, 10, '2'); } },
  bandana: { down: (h) => { h.r(0, 4, 11, 'b'); h.r(1, 3, 12, 'b'); h.r(2, 2, 13, 'b'); h.r(3, 1, 14, 'd'); h.dots(0, 2); h.p(13, 0, 'b'); h.p(14, 1, 'd'); }, side: (h) => { h.r(0, 4, 11, 'b'); h.r(1, 3, 12, 'b'); h.r(2, 2, 13, 'b'); h.r(3, 1, 14, 'd'); h.p(13, 0, 'b'); h.p(14, 1, 'd'); h.dots(0, 2); } },
  chef: { down: (h) => { h.r(-2, 4, 11, 'b'); h.r(-1, 3, 12, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 4, 11, 'd'); h.r(2, 2, 13, '2'); h.r(3, 2, 13, 'd'); h.p(6, -2, 'l'); h.p(9, -1, 'd'); }, side: (h) => { h.r(-2, 4, 11, 'b'); h.r(-1, 3, 12, 'b'); h.r(0, 3, 12, 'b'); h.r(1, 4, 11, 'd'); h.r(2, 2, 13, '2'); h.r(3, 2, 13, 'd'); } },
  phones: { down: (h) => { h.r(-1, 4, 11, 'b'); h.p(3, 0, 'b'); h.p(12, 0, 'b'); h.p(2, 1, 'b'); h.p(13, 1, 'b'); for (let r = 5; r <= 8; r++) { h.p(1, r, r % 3 ? 'b' : '2'); h.p(14, r, r % 3 ? 'b' : '2'); } }, side: (h) => { h.r(-1, 4, 11, 'b'); h.p(12, 0, 'b'); for (let r = 6; r <= 9; r++) h.r(r, 8, 10, r === 6 || r === 9 ? 'd' : '2'); h.r(1, 7, 8, 'b'); for (let r = 1; r <= 5; r++) h.p(9, r, 'b'); } },
  ranger: { down: (h) => { h.r(-2, 5, 10, 'b'); h.r(-1, 4, 11, 'b'); h.r(0, 4, 11, 'b'); h.r(1, 4, 11, '2'); h.r(2, 1, 14, 'l'); h.r(3, 1, 14, 'd'); h.p(7, -2, 'd'); h.p(8, -2, 'd'); }, side: (h) => { h.r(-2, 5, 10, 'b'); h.r(-1, 4, 11, 'b'); h.r(0, 4, 11, 'b'); h.r(1, 4, 11, '2'); h.r(2, 1, 14, 'l'); h.r(3, 1, 14, 'd'); } },
  kepi: { down: (h) => { h.r(-1, 3, 12, 'b'); h.r(0, 2, 13, 'b'); h.r(1, 2, 13, 'b'); h.r(2, 2, 13, '2'); h.r(3, 3, 12, 'dd'); h.p(7, 0, 'acc'); h.p(8, 0, 'acc'); }, side: (h) => { h.r(-1, 3, 12, 'b'); h.r(0, 2, 13, 'b'); h.r(1, 2, 13, 'b'); h.r(2, 2, 13, '2'); h.r(3, 1, 4, 'dd'); h.p(3, 1, 'acc'); } },
  veil: { down: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 2, 13, 'b'); h.r(1, 1, 14, 'l'); for (let r = 2; r <= 13; r++) { const a = r < 11 ? 1 : 2, b = r < 11 ? 14 : 13; if (r >= 6 && r <= 12) { h.mesh(r, a, 2); h.mesh(r, 13, b); } else h.mesh(r, a, b); } h.r(5, 3, 12, 'd'); }, up: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 2, 13, 'b'); h.r(1, 1, 14, 'l'); for (let r = 2; r <= 13; r++) h.mesh(r, r < 11 ? 1 : 2, r < 11 ? 14 : 13); }, side: (h) => { h.r(-1, 4, 11, 'b'); h.r(0, 2, 13, 'b'); h.r(1, 1, 14, 'l'); for (let r = 2; r <= 13; r++) h.mesh(r, 1, 14); } },
  mask: { down: (h) => { h.r(2, 1, 14, 'd'); h.r(1, 3, 6, '2'); h.r(1, 9, 12, '2'); h.r(1, 7, 8, 'b'); h.r(0, 3, 12, 'b'); h.p(14, -1, 'b'); h.p(14, 0, 'b'); h.p(14, 1, 'b'); }, side: (h) => { h.r(2, 1, 14, 'd'); h.r(1, 1, 5, '2'); h.r(0, 2, 5, 'b'); h.p(9, -1, 'b'); h.p(9, 0, 'b'); } },
  beret: { down: (h) => { h.r(-1, 3, 10, 'b'); h.r(0, 2, 13, 'b'); h.r(1, 1, 14, 'b'); h.r(2, 2, 13, 'd'); h.p(7, -2, 'd'); }, side: (h) => { h.r(-1, 4, 12, 'b'); h.r(0, 2, 14, 'b'); h.r(1, 2, 14, 'b'); h.r(2, 3, 13, 'd'); h.p(8, -2, 'd'); } },
  turban: { down: (h) => { h.r(-2, 5, 10, 'b'); h.r(-1, 3, 12, 'b'); h.r(0, 2, 13, '2'); h.r(1, 1, 14, 'b'); h.r(2, 1, 14, '2'); h.r(3, 1, 14, 'd'); h.p(7, 1, 'acc'); }, side: (h) => { h.r(-2, 5, 11, 'b'); h.r(-1, 3, 13, 'b'); h.r(0, 2, 14, '2'); h.r(1, 1, 14, 'b'); h.r(2, 1, 14, '2'); h.r(3, 1, 14, 'd'); } },
  flower: { down: (h) => { h.p(12, 1, '2'); h.p(13, 2, '2'); h.p(11, 2, '2'); h.p(12, 3, '2'); h.p(12, 2, 'acc'); h.p(13, 3, 'b'); }, side: (h) => { h.p(9, 1, '2'); h.p(10, 2, '2'); h.p(8, 2, '2'); h.p(9, 3, '2'); h.p(9, 2, 'acc'); } },
  headband: { down: (h) => { h.r(2, 2, 13, 'b'); h.r(3, 1, 14, 'd'); h.p(4, 2, 'l'); }, side: (h) => { h.r(2, 2, 13, 'b'); h.r(3, 1, 14, 'd'); } },
};
function hatPainter(p, P, ht, flipX) {
  const tone = (t) => ({ b: P.hat.b, d: P.hat.d, l: P.hat.l, dd: P.hat.dd, 2: P.hat2.b, acc: P.acc.b }[t]);
  const X = (x) => (flipX ? 15 - x : x);
  return {
    p: (x, r, t) => p.px(X(x), ht + r, tone(t)),
    r(r, a, b, t) { for (let x = a; x <= b; x++) this.p(x, r, t); },
    weave(r0, r1) { for (let r = r0; r <= r1; r++) for (let x = 0; x < 16; x++) if ((x + r) % 3 === 0 && p.has(X(x), ht + r)) this.p(x, r, 'd'); },
    dots(r0, r1, xa = 0, xb = 15) { for (let r = r0; r <= r1; r++) for (let x = xa; x <= xb; x++) if ((x * 2 + r) % 4 === 0 && p.has(X(x), ht + r)) this.p(x, r, '2'); },
    stripe(r0, r1) { for (let x = 0; x < 16; x++) if (x % 2 && p.has(X(x), ht + r0)) for (let r = r0; r <= r1; r++) if (p.has(X(x), ht + r)) this.p(x, r, 'd'); },
    mesh(r, a, b) { for (let x = a; x <= b; x++) if ((x + r) % 2 === 0 || x === a || x === b) this.p(x, r, (x + r) % 4 === 0 ? 'b' : 'd'); },
  };
}
function drawHat(p, P, s, ht, dir) {
  const H = HATS[s.hat?.[0]];
  if (!H) return;
  const fn = dir === 'down' ? H.down : dir === 'up' ? H.up ?? H.down : H.side ?? H.down;
  fn(hatPainter(p, P, ht, dir === 'up' && !H.up ? false : false));
}
const HAT_HIDES = new Set(['hijab', 'tignon', 'beanie', 'helmet', 'turban', 'veil']);

/* ---------------- body ---------------- */
function pattern(kind, x, y) {
  switch (kind) {
    case 'stripes': return y % 2 === 0;
    case 'vstripes': return x % 2 === 0;
    case 'dots': return (x + 2 * y) % 4 === 0;
    case 'floral': return (x * 3 + y * 2) % 5 === 0;
    case 'check': return (x + y) % 2 === 0;
    case 'madras': return x % 3 === 0 || y % 3 === 0;
    case 'zigzag': return (x + (y % 2)) % 3 === 0;
    case 'band': return y % 4 === 1;
    default: return false;
  }
}
function fillCloth(p, P, s, x, y, base, edge) {
  const pat = s.top[3];
  if (pat && pattern(pat, x, y)) p.px(x, y, pat === 'floral' && (x + y) % 2 ? P.acc.b : P.top2.b);
  else p.px(x, y, edge ? base.d : base.b);
}

function torso(p, P, s, g, dir) {
  const [x0, x1] = dir === 'left' ? g.sw : g.w;
  const style = s.top[0];
  for (let y = g.tt; y < g.lt; y++)
    for (let x = x0; x <= x1; x++) fillCloth(p, P, s, x, y, P.top, dir === 'left' ? x === x1 : x === x1 || y === g.lt - 1);
  if (style === 'jacket' || style === 'vest') {
    for (let y = g.tt; y < g.lt; y++) { if (dir === 'down') { p.px(x0, y, P.top2.b); p.px(x0 + 1, y, P.top2.b); p.px(x1, y, P.top2.d); p.px(x1 - 1, y, P.top2.b); } else if (dir === 'up') p.row(y, x0, x1, y === g.lt - 1 ? P.top2.d : P.top2.b); else { p.row(y, x0 + 1, x1, P.top2.b); p.px(x1, y, P.top2.d); } }
  }
  if (style === 'overalls') {
    for (let y = g.tt + 1; y < g.lt; y++) if (dir !== 'left') p.row(y, x0 + 1, x1 - 1, P.bot.b); else p.row(y, x0, x1 - 1, P.bot.b);
    if (dir === 'down') { p.px(x0 + 1, g.tt, P.bot.d); p.px(x1 - 1, g.tt, P.bot.d); p.px(x0 + 2, g.tt + 1, P.acc.b); p.px(x1 - 2, g.tt + 1, P.acc.b); p.row(g.tt + 2, 6, 9, P.bot.d); }
  }
  if (s.apron) {
    const top = s.apronFull ? g.tt : g.tt + 1;
    if (dir === 'down') { for (let y = top; y <= g.lt + 1; y++) p.row(y, x0 + 1, x1 - 1, y > g.lt ? P.apron.d : P.apron.b); p.px(x0 + 1, g.tt, P.apron.d); p.px(x1 - 1, g.tt, P.apron.d); p.row(g.lt, 6, 9, P.apron.d); }
    else if (dir === 'up') { p.row(g.lt - 1, x0, x1, P.apron.d); p.px(7, g.lt, P.apron.b); p.px(8, g.lt, P.apron.b); }
    else for (let y = top; y <= g.lt + 1; y++) { p.px(x0, y, P.apron.b); p.px(x0 - 1, y, y > g.lt - 1 ? P.apron.d : null); }
  }
  if (s.sash && dir !== 'down') p.row(g.lt - 1, x0, x1, P.acc.b);
  if (dir !== 'down') return;
  // necklines and details
  const cx = 7;
  if (style === 'shirt' || style === 'uniform' || style === 'jacket') { p.px(cx - 1, g.tt, P.white.b); p.px(cx + 2, g.tt, P.white.b); p.px(cx, g.tt, P.skin.b); p.px(cx + 1, g.tt, P.skin.d); for (let y = g.tt + 1; y < g.lt; y++) if (style !== 'jacket') p.px(cx + (y % 2), y, P.top.l); }
  else if (style === 'polo') { p.px(cx, g.tt, P.top2.b); p.px(cx + 1, g.tt, P.top2.b); p.px(cx + 1, g.tt + 1, P.top.l); }
  else if (style === 'kurta') { p.row(g.tt, cx, cx + 1, P.top2.b); for (let y = g.tt + 1; y < g.lt; y++) p.px(cx + 1, y, P.top2.b); }
  else if (style === 'hoodie') { p.px(cx, g.tt + 1, P.white.b); p.px(cx + 1, g.tt + 1, P.white.b); p.row(g.lt - 1, cx - 1, cx + 2, P.top.d); }
  else if (style === 'sari') { for (let y = g.tt; y < g.lt + 2; y++) { const x = Math.min(x1 - 1, x0 + (y - g.tt) * 2); p.px(x, y, P.top2.b); p.px(x + 1, y, P.top2.d); } }
  else if (style === 'dress' || style === 'tank') { p.row(g.tt, cx - 1, cx + 2, P.skin.b); p.px(x0 + 1, g.tt, P.top.b); p.px(x1 - 1, g.tt, P.top.b); }
  else if (style === 'wetsuit') { for (let y = g.tt; y < g.lt; y++) p.px(x0 + 1, y, P.top2.b); p.row(g.tt, cx, cx + 1, P.top2.b); }
  else if (style === 'tee') p.row(g.tt, cx, cx + 1, P.skin.d);
  if (style === 'uniform') { p.px(x0, g.tt, P.acc.b); p.px(x1, g.tt, P.acc.b); p.px(x0 + 1, g.tt + 2, P.acc.b); }
  if (s.tie) { for (let y = g.tt + 1; y < g.lt; y++) p.px(cx + (y === g.lt - 1 ? 0 : 0), y, P.acc.d); p.px(cx + 1, g.tt + 1, P.acc.b); }
  if (s.scarf) { p.row(g.tt, x0 + 1, x1 - 1, P.acc.b); p.row(g.tt + 1, x0 + 2, x0 + 3, P.acc.d); p.px(x0 + 2, g.tt + 2, P.acc.b); }
  if (s.beads) { p.px(cx - 1, g.tt + 1, P.acc.b); p.px(cx, g.tt + 1, P.acc.l); p.px(cx + 1, g.tt + 1, P.acc.b); p.px(cx + 2, g.tt + 1, P.acc.l); }
  if (style === 'sega') { p.row(g.tt, x0 + 1, x1 - 1, P.skin.b); for (let x = x0; x <= x1; x++) if (x % 2) p.px(x, g.tt + 1, P.white.b); }
  if (s.sash) { p.row(g.lt - 1, x0, x1, P.acc.b); p.px(x1, g.lt, P.acc.d); p.px(x1 - 1, g.lt, P.acc.b); }
  if (s.belt) { p.row(g.lt - 1, x0, x1, P.ink.b); p.px(cx, g.lt - 1, P.acc.b); }
  if (s.badge) p.px(x1 - 1, g.tt + 1, P.acc.l);
  if (s.pocket) { p.px(x0 + 1, g.tt + 1, P.top.d); p.px(x0 + 2, g.tt + 1, P.top.d); }
}

function arms(p, P, s, g, dir, f) {
  const sleeve = s.sleeve ?? (['tank', 'dress', 'overalls', 'vest', 'sari'].includes(s.top[0]) ? 0 : ['jacket', 'hoodie', 'uniform', 'kurta', 'wetsuit'].includes(s.top[0]) ? 9 : 2);
  const armCol = (x, y0, y1, side) => {
    for (let y = y0; y <= y1; y++) {
      const isHand = y === y1;
      const cloth = !isHand && y - y0 < sleeve;
      const clothC = s.top[0] === 'vest' || s.top[0] === 'jacket' ? P.top2 : P.top;
      p.px(x, y, cloth ? (side ? clothC.d : clothC.b) : isHand ? P.skin.l : side ? P.skin.d : P.skin.b);
    }
    if (s.top[0] === 'overalls' || s.top[0] === 'vest') { const shirt = s.shirtSleeve; if (shirt) p.px(x, y0, shirt); }
  };
  if (dir === 'left') {
    const ax = 7 + (f === 1 ? -1 : f === 2 ? 1 : 0);
    armCol(ax, g.tt, g.lt, false);
    p.px(ax + 1, g.tt, (sleeve ? P.top : P.skin).d);
    return;
  }
  const [x0, x1] = g.w;
  const swingL = f === 2 ? -1 : 0, swingR = f === 1 ? -1 : 0;
  armCol(x0 - 1, g.tt, g.lt + swingL, false);
  armCol(x1 + 1, g.tt, g.lt + swingR, true);
}

function legs(p, P, s, g, dir, f) {
  const bs = s.bot[0];
  const shoe = s.shoe?.[0] ?? 'shoe';
  const cloth = (y, leg) => {
    if (bs === 'pants' || bs === 'rolled') return bs === 'rolled' && y === 20 ? P.skin.b : bs === 'rolled' && y === 19 ? P.bot.l : leg ? P.bot.d : P.bot.b;
    if (bs === 'shorts' || bs === 'skirt') return y <= g.lt ? (leg ? P.bot.d : P.bot.b) : leg ? P.skin.d : P.skin.b;
    if (bs === 'longskirt') return leg ? P.bot.d : P.bot.b;
    return P.skin.b;
  };
  const feet = (xa, xb, y0, leg) => {
    const c = shoe === 'bare' ? P.skin : shoe === 'sandal' ? null : P.shoe;
    for (let y = y0; y <= y0 + 1; y++)
      for (let x = xa; x <= xb; x++) {
        if (shoe === 'sandal') p.px(x, y, y === y0 ? P.skin.b : P.shoe.b);
        else if (shoe === 'sneaker') p.px(x, y, y === y0 ? P.shoe.b : P.white.b);
        else p.px(x, y, x === xb || y === y0 + 1 ? c.d : c.b);
      }
    if (shoe === 'boot') p.row(y0 - 1, xa, xb, P.shoe.b);
  };
  if (dir === 'left') {
    const pose = f === 0 ? [[6, 9]] : [[4, 6], [9, 11]];
    if (f === 0) {
      for (let y = g.lt; y <= 20; y++) p.row(y, 6, 9, cloth(y, false));
      for (let y = g.lt; y <= 20; y++) p.px(8, y, cloth(y, true));
      feet(5, 9, 21, false);
    } else {
      const near = f === 1;
      for (let y = g.lt; y <= 20; y++) { const k = y - g.lt; p.row(y, 6 - Math.min(k, 2), 7 - Math.min(k, 2), cloth(y, !near)); p.row(y, 8 + Math.min(k, 2), 9 + Math.min(k, 2), cloth(y, near)); }
      feet(3, 5, 21, false); feet(10, 12, 20, true);
    }
    if (bs === 'sega') return;
    if (bs === 'skirt' || bs === 'longskirt') { const yEnd = bs === 'skirt' ? g.lt + 1 : 20; for (let y = g.lt; y <= yEnd; y++) p.row(y, 4, 11, y === yEnd ? P.bot.d : P.bot.b); }
    void pose;
    return;
  }
  const [x0, x1] = g.w;
  // Two-pixel centre gap keeps both legs and feet readable at every build.
  const L = [Math.min(x0 + 1, 5), 6], R = [9, Math.max(x1 - 1, 10)];
  const leg = (xs, lift, shade) => {
    const yEnd = 20 - lift;
    for (let y = g.lt - (f ? 1 : 0); y <= yEnd; y++) for (let x = xs[0]; x <= xs[1]; x++) p.px(x, y, cloth(y, shade || x === xs[1]));
    feet(xs[0] - (xs === L ? 1 : 0), xs[1] + (xs === R ? 1 : 0), yEnd + 1, shade);
  };
  const savedDy = p.dy;
  p.dy = 0;
  leg(L, f === 1 ? 1 : 0, false);
  leg(R, f === 2 ? 1 : 0, true);
  p.dy = savedDy;
  if (bs === 'skirt' || bs === 'longskirt') {
    const yEnd = bs === 'skirt' ? g.lt + 1 : 19;
    for (let y = g.lt; y <= yEnd; y++) {
      const flare = Math.min(y - g.lt, 1);
      for (let x = x0 - flare; x <= x1 + flare; x++) fillCloth(p, P, { top: s.skirtPat ? ['', 0, 0, s.skirtPat] : ['', 0, 0, null] }, x, y, P.bot, x === x1 + flare || y === yEnd);
    }
  }
}

// Séga skirt: full circular flare, contrasting ruffle band and a white petticoat scallop that swings with each step.
function segaSkirt(p, P, lt, x0, x1, sway, front) {
  if (front) p.row(lt, x0, x1, P.acc.b);
  for (let y = lt + (front ? 1 : 0); y <= 20; y++) {
    const k = Math.min(y - lt, 3), sh = k >= 2 ? sway : 0;
    const a = Math.max(1, x0 - 1 - k + sh), b = Math.min(14, x1 + 1 + k + sh);
    const band = y === 19 ? P.top2 : null;
    for (let x = a; x <= b; x++) p.px(x, y, band ? (x % 2 ? band.b : band.l) : y === 20 ? P.bot.d : x === b || (x - a) % 3 === 2 && y > lt ? P.bot.d : P.bot.b);
  }
  const a = Math.max(1, x0 - 4 + sway), b = Math.min(14, x1 + 4 + sway);
  for (let x = a; x <= b; x++) if ((x - a) % 2 === 0 && (x < x0 || x > x1)) p.px(x, 21, P.white.b);
}

/* ---------------- props ---------------- */
// Templates in down view, grip point placed at the hand. 'a/A' prop, 'b/B' prop2, 'w' light, 'k' ink, 'g' green, 'r' red, 'y' yellow.
const PROPS = {
  rod: { t: ['w.', 'a.', 'a.', 'a.', 'a.', 'a.', 'a.', 'a.', 'a.', 'a.', 'AA', 'kA'], grip: [0, 10], side: { t: ['w......', '.a.....', '..a....', '...a...', '....a..', '.....aA', '......A'], grip: [6, 6] } },
  basket: { t: ['..A..', '.A.A.', 'aAaAa', 'AaAaA', '.AAA.'], grip: [2, 0] },
  fishbasket: { t: ['..A..', '.A.A.', 'bwbwb', 'aAaAa', '.AAA.'], grip: [2, 0] },
  fish: { t: ['.k.', '.a.', 'aaa', 'awa', 'aaA', '.A.', 'A.A'], grip: [1, 0] },
  machete: { t: ['A', 'a', 'w', 'w', 'w', 'b'], grip: [0, 1] },
  pan: { t: ['kkk...', '..AaaA', '..AAAA'], grip: [0, 0] },
  coconut: { t: ['.g.', 'aaA', 'aAA', '.A.'], grip: [1, 1] },
  cup: { t: ['ww.', 'wwk', 'bw.'], grip: [0, 1] },
  kettle: { t: ['.k..', 'aaa.', 'aaaA', 'AAA.'], grip: [1, 0] },
  wrench: { t: ['w.w', 'www', '.w.', '.a.', '.a.'], grip: [1, 3] },
  tire: { t: ['.kkk.', 'k.w.k', 'kw.wk', 'k.w.k', '.kkk.'], grip: [0, 2] },
  bouquet: { t: ['r.y.r', '.ryr.', 'y.g.y', '.ggg.', '..g..', '..b..'], grip: [2, 4] },
  cane: { t: ['aa', '.a', '.a', '.a', '.a', '.a', '.A'], grip: [1, 1] },
  baguette: { t: ['..a', '.aA', 'aA.', 'A..'], grip: [1, 2] },
  letters: { t: ['wwww', 'wrrw', 'wwww', 'bbbb'], grip: [0, 1] },
  scissors: { t: ['w.w', '.w.', 'kak', 'k.k'], grip: [1, 2] },
  ship: { t: ['..w..', '.ww.b', 'www.b', 'aaaaa', '.AAA.'], grip: [2, 3] },
  palette: { t: ['.aaa.', 'arybA', 'agaAA', '.AA..'], grip: [0, 2] },
  suitcase: { t: ['.kk.', 'aaaa', 'abba', 'aaaa', 'AAAA'], grip: [1, 0] },
  book: { t: ['aaw', 'aaw', 'aaw', 'AAw'], grip: [1, 1] },
  ball: { t: ['.aw.', 'awab', 'aaba', '.AA.'], grip: [1, 0] },
  icecream: { t: ['.r.', 'rww', '.b.', '.b.'], grip: [1, 3] },
  sign: { t: ['wwww', 'wkkw', 'wwww', '.a..', '.a..'], grip: [1, 4] },
  mic: { t: ['kk', 'kk', '.a', '.a'], grip: [1, 3] },
  clipboard: { t: ['.k.', 'aaa', 'www', 'wkw', 'www'], grip: [0, 3] },
  wateringcan: { t: ['A...', '.aaa', '.aaA', '.AAA'], grip: [2, 1] },
  smoker: { t: ['w..', 'ww.', '.k.', 'aaa', 'aAa', 'AAA'], grip: [1, 3] },
  paddle: { t: ['aa', 'aa', 'AA', '.a', '.a', '.a', '.a', '.a', '.A'], grip: [1, 7] },
  guitar: { t: ['k...', '.a..', '..a.', '.aaa', 'akaa', 'aaaA', '.AA.'], grip: [2, 3] },
  ravann: { t: ['.aaa.', 'awwwa', 'awwwa', 'awwwa', '.AAA.'], grip: [2, 2] },
  crate: { t: ['ryry', 'aaaa', 'AAAA'], grip: [1, 0] },
  bananas: { t: ['.a.', 'yyy', 'yyy', 'yyb', '.y.'], grip: [1, 0] },
  cloth: { t: ['ab', 'ba', 'ab', 'ba', 'ab', 'BB'], grip: [0, 2] },
  newspaper: { t: ['wwww', 'wkkw', 'wwkw', 'wkww'], grip: [0, 1] },
  cooler: { t: ['wwww', 'aaaa', 'aAwa', 'AAAA'], grip: [1, 0] },
  teapot: { t: ['.k..', 'aaaa', 'aaaA', 'AAA.'], grip: [0, 1] },
  lantern: { t: ['.k.', 'aya', 'aya', '.A.'], grip: [1, 0] },
  spoon: { t: ['ww', 'w.', 'a.', 'a.'], grip: [0, 2] },
  jar: { t: ['kk', 'wb', 'wb', 'bb'], grip: [0, 1] },
  trowel: { t: ['a', 'a', 'w', 'w', 'w'], grip: [0, 1] },
  honey: { t: ['kk.', 'yyy', 'yaa', 'aaA'], grip: [1, 1] },
  map: { t: ['wgwb', 'gwbw', 'wbgw'], grip: [0, 1] },
  pole: { t: ['a', 'a', 'a', 'a', 'a', 'a', 'A', 'A', 'A'], grip: [0, 4] },
  hammer: { t: ['www', '.a.', '.a.', '.A.'], grip: [1, 2] },
  plant: { t: ['g.g', 'ggg', '.g.', 'aaa', 'AAA'], grip: [1, 3] },
  anemometer: { t: ['w.w.w', '.www.', '..a..', '..a..', '..a..', '..a..', '..A..', '..A..'], grip: [2, 6] },
  comb: { t: ['aaa', 'k.k'], grip: [1, 0] },
  ticket: { t: ['aa', 'aw', 'AA'], grip: [0, 1] },
  brush: { t: ['r', 'w', 'a', 'a'], grip: [0, 3] },
  phone: { t: ['kk', 'kb', 'kk'], grip: [0, 1] },
  kite: { t: ['.r.', 'ryb', '.b.', '..w', '..w'], grip: [2, 4] },
  shell: { t: ['.w.', 'waw', 'AwA'], grip: [1, 1] },
  doll: { t: ['.a.', 'aba', '.b.', 'b.b'], grip: [1, 1] },
  bag: { t: ['.kk.', 'aaaa', 'abba', 'AAAA'], grip: [1, 0] },
  net: { t: ['a.a.a', '.a.a.', 'a.a.a', '.a.a.', '..A..'], grip: [2, 4] },
  spear: { t: ['w', 'w', 'a', 'a', 'a', 'a', 'a', 'A'], grip: [0, 5] },
  flute: { t: ['a', 'k', 'a', 'k', 'a'], grip: [0, 3] },
  triangle: { t: ['..w..', '.w.w.', 'wwwww', '..k..'], grip: [2, 3] },
  saw: { t: ['ww', 'ww', 'wk', 'wa', '.a'], grip: [1, 3] },
  camera: { t: ['kkk', 'kwk', 'kkk'], grip: [1, 1] },
};
const PROP_COLORS = (P) => ({ a: P.prop.b, A: P.prop.d, b: P.prop2.b, B: P.prop2.d, w: P.white.b, k: P.ink.b, g: '#3aa84a', r: '#e8404a', y: '#f6d04a' });
function semColors(P, sem) {
  const m = PROP_COLORS(P);
  if (sem) for (const k of ['g', 'r', 'y']) m[k] = P.prop2.b;
  return m;
}

const clampX = (x, w) => Math.max(1, Math.min(15 - w, x));
function heldProp(p, P, s, g, dir, f, sem) {
  const def = PROPS[s.prop?.[0]];
  if (!def) return;
  const map = semColors(P, sem);
  if (dir === 'left') {
    const t = def.side ?? def;
    const ax = 7 + (f === 1 ? -1 : f === 2 ? 1 : 0);
    p.tpl(t.t, map, clampX(ax - t.grip[0] - (def.side ? 0 : 1), t.t[0].length), g.lt - t.grip[1]);
    return;
  }
  const hx = dir === 'down' ? g.w[1] + 1 : g.w[0] - 1;
  const hy = g.lt + (dir === 'down' && f === 1 ? -1 : 0);
  const flip = dir === 'up';
  const w = def.t[0].length;
  const x = flip ? hx - (w - 1 - def.grip[0]) : hx - def.grip[0];
  p.tpl(def.t, map, clampX(x, w), hy - def.grip[1], flip);
}

// Worn items (back/front) drawn in a dedicated pass.
function worn(p, P, s, g, dir, phase) {
  const kind = s.wear;
  if (!kind) return;
  const [x0, x1] = dir === 'left' ? g.sw : g.w;
  const A = P.prop2;
  if (kind === 'backpack') {
    if (phase === 'front' && dir === 'down') for (let y = g.tt; y < g.lt; y++) { p.px(x0 + 1, y, A.d); p.px(x1 - 1, y, A.d); }
    if (phase === 'front' && dir === 'up') { for (let y = g.tt - 1; y < g.lt; y++) p.row(y, x0, x1, y === g.tt - 1 ? A.l : A.b); p.row(g.tt + 1, x0 + 1, x1 - 1, A.d); p.px(7, g.tt + 2, P.acc.b); }
    if (phase === 'back' && dir === 'left') for (let y = g.tt - 1; y < g.lt; y++) p.row(y, x1 - 1, x1 + 2, y === g.tt - 1 ? A.l : A.b);
  }
  if (kind === 'teabasket') {
    if (phase === 'back' && dir === 'down') for (let y = g.tt - 4; y < g.lt; y++) { p.px(x0 - 1, y, (y & 1) ? A.b : A.d); p.px(x1 + 1, y, (y & 1) ? A.b : A.d); p.px(x0 - 2, y, A.d); p.px(x1 + 2, y, A.d); }
    if (phase === 'front' && dir === 'down') for (let y = g.tt; y < g.lt; y++) p.px(x0 + (y - g.tt) + 1, y, P.acc.d);
    if (phase === 'front' && dir === 'up') for (let y = g.tt - 5; y <= g.lt; y++) for (let x = x0 - 1; x <= x1 + 1; x++) p.px(x, y, y === g.tt - 5 ? A.l : (x + y) % 2 ? A.b : A.d);
    if (phase === 'back' && dir === 'left') for (let y = g.tt - 5; y <= g.lt; y++) p.row(y, x1, x1 + 3, y === g.tt - 5 ? A.l : (y % 2 ? A.b : A.d));
  }
  if (kind === 'satchel' && phase === 'front') {
    if (dir === 'down') { for (let y = g.tt; y < g.lt; y++) p.px(x0 + (y - g.tt) * 2, y, A.d); p.row(g.lt - 1, x1 - 1, x1 + 1, A.b); p.row(g.lt, x1 - 1, x1 + 1, A.d); p.px(x1, g.lt - 1, P.acc.b); }
    else if (dir === 'up') { for (let y = g.tt; y < g.lt; y++) p.px(x1 - (y - g.tt) * 2, y, A.d); }
    else { p.row(g.lt - 1, x0 - 1, x0 + 2, A.b); p.row(g.lt, x0 - 1, x0 + 2, A.d); }
  }
  if (kind === 'camera' && phase === 'front') {
    if (dir === 'down') { p.px(x0 + 1, g.tt, P.ink.b); p.px(x1 - 1, g.tt, P.ink.b); p.row(g.tt + 1, 6, 9, P.ink.b); p.row(g.tt + 2, 6, 9, P.ink.b); p.px(7, g.tt + 1, P.white.b); p.px(8, g.tt + 2, '#6ab0e8'); }
    else if (dir === 'left') { p.row(g.tt + 1, x0 - 2, x0, P.ink.b); p.px(x0 - 2, g.tt + 1, '#6ab0e8'); }
  }
  if (kind === 'binoculars' && phase === 'front' && dir !== 'up') {
    const bx = dir === 'down' ? 6 : x0 - 2;
    p.row(g.tt + 1, bx, bx + 3, A.d); p.row(g.tt + 2, bx, bx + 3, A.b); if (dir === 'down') { p.px(bx, g.tt + 2, P.ink.b); p.px(bx + 3, g.tt + 2, P.ink.b); }
  }
  if (kind === 'dhol' && phase === 'front') {
    if (dir === 'down') { for (let y = g.lt - 2; y <= g.lt + 1; y++) { p.row(y, x0 - 1, x1 + 1, (y + 0) % 2 ? A.b : A.d); p.px(x0 - 2, y, P.white.b); p.px(x1 + 2, y, P.white.d); } p.row(g.lt - 2, x0, x1, A.l); }
    else if (dir === 'left') for (let y = g.lt - 2; y <= g.lt + 1; y++) p.row(y, 2, 6, y === g.lt - 2 || y === g.lt + 1 ? A.d : P.white.b);
    else { p.px(x0 - 2, g.lt - 1, A.b); p.px(x1 + 2, g.lt - 1, A.b); p.px(x0 - 2, g.lt, A.d); p.px(x1 + 2, g.lt, A.d); }
  }
  if (kind === 'tray' && phase === 'front') {
    if (dir === 'down') { p.row(g.tt + 2, x0 - 2, x1 + 2, A.b); p.row(g.tt + 3, x0 - 1, x1 + 1, A.d); for (let x = x0 - 1; x <= x1 + 1; x += 2) p.px(x, g.tt + 1, x % 4 ? P.acc.b : P.acc.l); }
    else if (dir === 'left') { p.row(g.tt + 2, 1, x0, A.b); p.px(1, g.tt + 1, P.acc.b); p.px(3, g.tt + 1, P.acc.l); }
  }
  if (kind === 'lanyard' && phase === 'front' && dir === 'down') { p.px(6, g.tt, P.acc.b); p.px(9, g.tt, P.acc.b); p.px(7, g.tt + 1, P.acc.b); p.row(g.tt + 2, 7, 8, P.white.b); }
  if (kind === 'guitarback') {
    if (phase === 'front' && dir === 'down') for (let y = g.tt; y < g.lt; y++) p.px(x1 - (y - g.tt), y, P.ink.b);
    if (phase === 'front' && dir === 'up') { for (let y = g.tt - 4; y <= g.lt + 1; y++) p.row(y, y > g.tt ? 5 : 7, y > g.tt ? 10 : 8, y > g.tt ? A.b : P.ink.b); p.px(7, g.tt + 2, P.ink.b); }
    if (phase === 'back' && dir === 'left') for (let y = g.tt - 3; y <= g.lt; y++) p.row(y, 11, y > g.tt ? 13 : 12, y > g.tt ? A.b : P.ink.b);
  }
  if (kind === 'cape' && phase === 'back' && dir !== 'up') { for (let y = g.tt; y <= g.lt + 1; y++) { p.px(x0 - 1, y, A.d); p.px(x1 + 1, y, A.d); } }
  if (kind === 'cape' && phase === 'front' && dir === 'up') for (let y = g.tt; y <= g.lt + 1; y++) p.row(y, x0 - 1, x1 + 1, y === g.lt + 1 ? A.d : A.b);
}

/* ---------------- assemble ---------------- */
function geometry(s) {
  const a = AGES[s.age ?? 'adult'];
  const tall = ['chef', 'ranger', 'turban', 'beanie', 'tignon', 'beret'].includes(s.hat?.[0]) || (['bun', 'topknot'].includes(s.hair?.[0]) && !HAT_HIDES.has(s.hat?.[0]));
  const ht = a.ht + (tall && a.ht < 3 ? 1 : 0);
  const tt = ht + 13;
  const lt = 21 - a.ll;
  let w = WIDTH[s.build ?? 'mid'], sw = SIDE_W[s.build ?? 'mid'];
  if (s.age === 'child' && s.build !== 'broad') { w = [5, 10]; sw = [6, 10]; }
  return { ht, tt, lt, w, sw };
}

function frame(s, dir, f, sem) {
  const P = palette(s, sem);
  const g = geometry(s);
  const p = new Pen();
  const base = dir === 'right' ? 'left' : dir;
  const bob = f && base !== 'left' ? 1 : 0;
  const hairStyle = s.hair?.[0] ?? 'bald';
  const hidesHair = HAT_HIDES.has(s.hat?.[0]);
  // back layer: long hair behind the body
  p.dy = bob;
  if (!hidesHair && base === 'down') { const o = []; BACK_EXTRA[hairStyle]?.(o); if (LONGISH.has(hairStyle)) paintHair(p, o.filter(([, r]) => r > 12), P.hair, g.ht); }
  worn(p, P, s, g, base, 'back');
  if (base === 'up') heldProp(p, P, s, g, base, f, sem);
  p.dy = 0;
  legs(p, P, s, g, base, f);
  p.dy = bob;
  torso(p, P, s, g, base);
  if (s.bot[0] === 'sega') { const [a, b] = base === 'left' ? [5, 10] : g.w; segaSkirt(p, P, g.tt + 2, a, b, f === 1 ? -1 : f === 2 ? 1 : 0, base === 'down'); }
  if (base !== 'left') arms(p, P, s, g, base, f);
  head(p, P, g.ht, base);
  if (base === 'down') faceDown(p, P, s, g.ht);
  if (base === 'left') faceLeft(p, P, s, g.ht);
  if (!hidesHair) {
    const pts = base === 'down' ? (() => { const o = []; HAIR_DOWN[hairStyle]?.(o); return o; })() : base === 'up' ? hairUp(hairStyle) : hairLeft(hairStyle);
    paintHair(p, pts, P.hair, g.ht, s.hairTip ? (x, r) => (r > 9 ? s.hairTip : null) : null);
  }
  drawHat(p, P, s, g.ht, base);
  worn(p, P, s, g, base, 'front');
  if (base === 'left') arms(p, P, s, g, base, f);
  if (base !== 'up') heldProp(p, P, s, g, base, f, sem);
  let img = p.img;
  if (dir === 'right') { const m = new Img(16, 24); m.blit(img, 0, 0, true); img = m; }
  return sem ? img : img.outline(0.72, INK);
}

export function characterFrames(spec, sem = false) {
  const frames = [];
  for (const dir of ['down', 'up', 'left', 'right']) for (let f = 0; f < 3; f++) frames.push(frame(spec, dir, f, sem));
  return frames;
}

export const NPC_COUNT = CAST.length;
export function people() {
  return {
    player: { key: 'player', name: PLAYER.n, frames: characterFrames(PLAYER) },
    npcs: CAST.map((c, i) => ({ index: i, role: c.role, name: c.n, group: c.group, frames: characterFrames(c) })),
  };
}
export { PLAYER, CAST };
