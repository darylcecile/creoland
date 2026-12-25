import { Img, hash, mix } from './pixel.mjs';
import * as F from './flora.mjs';

const obj = (name, frames, anchor, collision, extra = {}) => ({ name, frames: [frames].flat(), anchor, collision, layer: 'ysort', ...extra });
/** Collision covering `cols` x `rows` tiles ending at the sprite bottom, centred on anchor x. */
const foot = (w, h, cols, rows = 1, ax = w / 2) => ({ x: Math.round(ax - cols * 8), y: h - rows * 16, w: cols * 16, h: rows * 16 });

function shadow(img, cx, cy, rx, ry) {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++)
    if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1 && !img.alpha(cx + x, cy + y)) img.set(cx + x, cy + y, '#0f2a1a', 90);
}

function rock(p, w, h, ramp = p.basalt) {
  const t = new Img(w, h);
  shadow(t, w / 2, h - 2, w / 2 - 2, 2);
  t.ball(w / 2, h / 2 + 1, w / 2 - 2, h / 2 - 3, ramp);
  t.ball(w / 2 - w / 6, h / 2, w / 4, h / 4, ramp);
  for (let i = 0; i < w / 4; i++) {
    const x = Math.floor(w / 4 + hash(i, 1, w) * w / 2), y = Math.floor(h / 3 + hash(i, 2, w) * h / 3);
    if (t.alpha(x, y)) t.set(x, y, ramp[0]);
  }
  return t.outline();
}

function seaRock(p, f) {
  const t = new Img(32, 32);
  for (let a = 0; a < 40; a++) {
    const ang = (a / 40) * Math.PI * 2, r = 13 + ((a + f) % 4 === 0 ? 1 : 0);
    t.set(16 + Math.cos(ang) * r, 18 + Math.sin(ang) * r * 0.55, (a + f) % 3 ? '#ffffff' : p.lagoon[3], 220);
  }
  t.ball(16, 16, 11, 10, p.basalt);
  t.ball(12, 13, 5, 4, p.basalt);
  return t.outline();
}

// --- buildings -----------------------------------------------------------
function lambrequin(t, x0, x1, y, white) {
  for (let x = x0; x <= x1; x++) {
    t.set(x, y, white[3]);
    if (x % 4 !== 3) t.set(x, y + 1, white[2]);
    if (x % 4 === 1 || x % 4 === 2) t.set(x, y + 2, white[2]);
    if (x % 4 === 1) t.set(x, y + 3, white[1]);
  }
}

function hipRoof(t, x0, x1, y0, y1, ramp, inset) {
  for (let y = y0; y <= y1; y++) {
    const k = (y1 - y) / (y1 - y0), ins = Math.round(k * inset);
    for (let x = x0 + ins; x <= x1 - ins; x++) {
      const rib = (x - x0) % 4;
      let c = rib === 0 ? ramp[0] : rib === 1 ? ramp[3] : ramp[2];
      if (y > y1 - 3) c = rib === 0 ? ramp[0] : ramp[1];
      if (x < x0 + ins + 2 || y === y0) c = ramp[3];
      if (x > x1 - ins - 2) c = ramp[1];
      t.set(x, y, c);
    }
  }
  for (let x = x0; x <= x1; x++) t.set(x, y1 + 1, ramp[0]);
}

function window_(t, x, y, p, shutter, open = true) {
  t.rect(x, y, 6, 8, (X, Y) => (Y === y || X === x ? '#1a2234' : '#2a3a58'));
  t.set(x + 4, y + 2, '#86b2f0'); t.set(x + 4, y + 3, '#5a7ab0');
  if (open) for (const sx of [x - 3, x + 6]) t.rect(sx, y, 3, 8, (X, Y) => (Y % 2 ? shutter[1] : shutter[2]));
}

function door(t, x, y, h, p) {
  t.rect(x, y, 8, h, (X, Y) => (X === x + 3 || X === x + 4 ? p.wood[0] : Y % 5 === 0 ? p.wood[1] : X < x + 3 ? p.wood[2] : p.wood[1]));
  t.set(x + 5, y + h / 2, '#f2cc66');
}

function creoleHouse(p, { wall, roof, shutter, w = 64, h = 64 }) {
  const t = new Img(w, h), cx = w / 2;
  shadow(t, cx, h - 4, w / 2 - 2, 3);
  // foundation and steps
  t.rect(2, h - 12, w - 4, 6, (x, y) => ((x + (y % 2) * 3) % 6 === 0 || y === h - 12 ? p.basalt[0] : p.basalt[(x >> 1) % 2 ? 2 : 1]));
  t.rect(cx - 6, h - 8, 12, 6, (x, y) => (y % 2 ? p.stone[1] : p.stone[3]));
  // back wall in veranda shade
  t.rect(4, 30, w - 8, h - 42, (x, y) => mix(wall[(x + y) % 7 === 0 ? 1 : 2], '#2a2a40', 0.28));
  door(t, cx - 4, 34, h - 46, p);
  window_(t, 12, 34, p, shutter);
  window_(t, w - 18, 34, p, shutter);
  // veranda floor
  t.rect(3, h - 14, w - 6, 2, (x) => (x % 4 ? p.wood[2] : p.wood[0]));
  // railing and posts
  for (let x = 4; x < w - 4; x++) {
    if (x > cx - 7 && x < cx + 6) continue;
    t.set(x, h - 22, p.white[3]); t.set(x, h - 17, p.white[2]);
    if (x % 2 === 0) for (let y = h - 21; y < h - 17; y++) t.set(x, y, p.white[2]);
  }
  for (const px of [4, 20, w - 22, w - 6]) t.rect(px, 30, 2, h - 44, (x) => (x === px ? p.white[3] : p.white[1]));
  hipRoof(t, 0, w - 1, 2, 26, roof, 10);
  lambrequin(t, 1, w - 2, 28, p.white);
  // dormer / gable vent
  t.rect(cx - 4, 8, 8, 6, (x, y) => (y === 8 ? p.white[3] : (x + y) % 2 ? p.white[2] : p.white[1]));
  return t.outline(0.7);
}

function boutik(p) {
  const t = creoleHouse(p, { wall: p.wallYellow, roof: p.roofGrey, shutter: p.shutterGreen });
  for (let x = 2; x < 62; x++) for (let y = 29; y < 34; y++) t.set(x, y, (x >> 2) % 2 ? '#e8483a' : '#ffffff');
  for (let x = 2; x < 62; x += 4) t.set(x + 1, 34, '#e8483a');
  t.rect(22, 16, 20, 7, (x, y) => (y === 16 || y === 22 ? p.wood[0] : p.wood[3]));
  for (const x of [25, 29, 33, 37]) t.rect(x, 18, 2, 3, x % 8 === 1 ? '#2c56a0' : '#d23a26');
  return t;
}

function tinHut(p) {
  const t = new Img(48, 48);
  shadow(t, 24, 45, 22, 2);
  t.rect(4, 22, 40, 22, (x, y) => mix(p.wallMint[(x % 8 === 0) ? 1 : 2], '#000000', y > 40 ? 0.15 : 0));
  door(t, 20, 28, 16, p);
  window_(t, 9, 27, p, p.shutterBlue, false);
  window_(t, 33, 27, p, p.shutterBlue, false);
  for (let y = 4; y < 22; y++) for (let x = 1; x < 47; x++) {
    const rib = x % 3;
    t.set(x, y, y === 4 ? p.metal[3] : rib === 0 ? p.metal[1] : (hash(x, y, 2) > 0.92 ? '#a0522d' : p.metal[2]));
  }
  for (let x = 1; x < 47; x++) t.set(x, 22, p.metal[0]);
  return t.outline();
}

function chapel(p) {
  const t = new Img(64, 80);
  shadow(t, 32, 77, 28, 2);
  t.rect(10, 40, 44, 36, (x, y) => p.white[y % 8 === 0 ? 1 : x < 14 ? 3 : 2]);
  hipRoof(t, 6, 57, 26, 40, p.roofRed, 6);
  t.rect(26, 6, 12, 34, (x) => p.white[x < 28 ? 3 : 2]);
  for (let y = 0; y < 8; y++) for (let x = 26 - 1 + Math.floor(y / 1.3); x <= 38 + 1 - Math.floor(y / 1.3) - 1; x++) t.set(x, 6 - (8 - y) + 8, p.roofRed[y < 4 ? 2 : 1]);
  t.rect(31, 0, 2, 7, '#f2cc66'); t.rect(29, 2, 6, 2, '#f2cc66');
  t.rect(29, 14, 6, 8, (x, y) => (y === 14 ? p.white[0] : '#3a2a20'));
  t.ball(32, 18, 1.5, 1.5, ['#a07020', '#c09030', '#f2cc66', '#fff0a0']);
  // arched door + windows
  t.rect(28, 58, 8, 18, (x, y) => (y === 58 ? p.wood[0] : p.wood[x < 32 ? 2 : 1]));
  for (const wx of [15, 44]) t.rect(wx, 50, 5, 12, (x, y) => (y < 52 ? '#86b2f0' : y % 4 === 0 ? '#1a2234' : '#4a7ed0'));
  return t.outline();
}

function shopfront(p, wall, awning) {
  const t = new Img(64, 64);
  shadow(t, 32, 61, 30, 2);
  t.rect(2, 8, 60, 52, (x, y) => wall[(y % 8 === 0) ? 1 : x % 16 === 0 ? 1 : 2]);
  t.rect(2, 4, 60, 4, wall[0]);
  for (const wy of [12, 26]) for (const wx of [8, 24, 40]) window_(t, wx + 3, wy, p, p.shutterBlue, false);
  for (let x = 2; x < 62; x++) for (let y = 40; y < 45; y++) t.set(x, y, (x >> 2) % 2 ? awning : '#ffffff');
  t.rect(6, 46, 52, 14, (x, y) => (y === 46 ? '#1a2234' : x % 12 === 0 ? p.metal[1] : '#3a5a88'));
  door(t, 28, 47, 13, p);
  return t.outline();
}

function gableHouse(p, roof, icon) {
  const t = new Img(64, 64);
  shadow(t, 32, 61, 30, 2);
  // brick wall
  t.rect(4, 30, 56, 30, (x, y) => ((y % 6 === 0) || ((x + (Math.floor(y / 6) % 2) * 6) % 12 === 0) ? '#d8d0bc' : '#f4eedc'));
  t.rect(2, 58, 60, 3, p.stone[1]);
  // roof: split light/dark halves with plank stripes, white fascia
  for (let y = 2; y < 28; y++) for (let x = 2; x < 62; x++) {
    const left = x < 32, stripe = x % 6 === 0;
    t.set(x, y, stripe ? roof[left ? 1 : 0] : roof[left ? 3 : 2]);
  }
  t.rect(2, 26, 60, 3, (x, y) => (y === 28 ? p.white[1] : p.white[3]));
  for (let y = 2; y < 26; y++) t.set(31, y, roof[0]), t.set(32, y, roof[0]);
  // gable sign
  t.rect(24, 16, 16, 13, (x, y) => (y === 16 || x === 24 || x === 39 ? p.white[1] : p.white[3]));
  t.template(icon, { r: roof[1], R: roof[3], k: '#3a3a4a' }, 28, 18);
  for (const wx of [12, 44]) {
    t.rect(wx - 2, 36, 10, 14, p.stone[1]);
    t.rect(wx, 38, 6, 10, (x, y) => (x - wx + y - 38 < 4 ? '#c8ecff' : '#3a9ad8'));
  }
  t.rect(27, 40, 10, 18, (x, y) => (x === 27 || x === 36 || y === 40 ? p.wood[0] : y % 4 === 0 ? p.wood[1] : p.wood[2]));
  t.set(34, 49, '#c0c8d6');
  return t.outline(0.7);
}
const ICONS = {
  potion: ['...kk...', '...kk...', '..krRk..', '.krrrRk.', '.krrrrk.', '..kkkk..'],
  cup: ['........', 'kkkkkk..', 'krrrRkk.', 'krrrRk.k', '.krrkkk.', '..kk....'],
  bus: ['.kkkkkk.', 'kRRRRRRk', 'krrrrrrk', 'kRrRrRrk', '.k.kk.k.', '........'],
  fish: ['........', '.kkk..k.', 'kRrrkkk.', 'krrrrrk.', '.kkk..k.', '........'],
};

function busStop(p) {
  const t = new Img(32, 32);
  shadow(t, 16, 30, 14, 1);
  for (const x of [3, 28]) t.rect(x, 10, 2, 20, p.metal[2]);
  t.rect(1, 6, 30, 5, (x, y) => (y === 6 ? p.busBlue[3] : p.busBlue[1]));
  t.rect(5, 22, 22, 2, p.wood[2]); t.rect(6, 24, 2, 5, p.wood[0]); t.rect(24, 24, 2, 5, p.wood[0]);
  t.rect(12, 13, 8, 6, (x, y) => (y === 13 ? '#ffffff' : '#f2cc66'));
  t.rect(14, 15, 4, 2, '#1c3466');
  return t.outline();
}

function marketStall(p, color, goods) {
  const t = new Img(32, 32);
  shadow(t, 16, 30, 15, 1);
  for (const x of [2, 28]) t.rect(x, 8, 2, 22, p.wood[1]);
  t.rect(1, 3, 30, 6, (x, y) => ((x >> 2) % 2 ? color : '#ffffff'));
  for (let x = 1; x < 31; x += 4) t.set(x + 1, 9, color);
  t.rect(3, 18, 26, 10, (x, y) => (y === 18 ? p.wood[3] : y % 3 === 0 ? p.wood[0] : p.wood[2]));
  for (let i = 0; i < 6; i++) t.ball(6 + i * 4, 17, 2, 2, goods[i % goods.length]);
  return t.outline();
}

// --- props ---------------------------------------------------------------
function sign(p) {
  const t = new Img(16, 16);
  t.rect(7, 9, 2, 6, p.wood[1]);
  t.rect(2, 3, 12, 7, (x, y) => (y === 3 ? p.wood[3] : p.wood[2]));
  for (const y of [5, 7]) t.rect(4, y, 8, 1, p.wood[0]);
  return t.outline();
}
function fence(p, vertical) {
  const t = new Img(16, 16);
  if (vertical) { t.rect(7, 0, 2, 16, p.wood[2]); for (const y of [2, 10]) t.rect(6, y, 4, 4, p.wood[1]); }
  else { for (const x of [1, 13]) t.rect(x, 4, 2, 11, p.wood[1]); for (const y of [6, 10]) t.rect(0, y, 16, 2, (x) => (x % 5 ? p.wood[3] : p.wood[2])); }
  return t.outline();
}
function crate(p) {
  const t = new Img(16, 16);
  t.rect(2, 4, 12, 11, (x, y) => (x === 2 || x === 13 || y === 4 || y === 14 || x - 2 === y - 4 ? p.wood[0] : y % 3 ? p.wood[2] : p.wood[1]));
  return t.outline();
}
function barrel(p) {
  const t = new Img(16, 16);
  t.ball(8, 9, 5, 6, p.wood);
  for (const y of [5, 12]) t.rect(3, y, 10, 1, p.metal[1]);
  return t.outline();
}
function bench(p) {
  const t = new Img(32, 16);
  t.rect(2, 4, 28, 3, (x, y) => (y === 4 ? p.wood[3] : p.wood[2]));
  t.rect(2, 9, 28, 2, p.wood[2]);
  for (const x of [4, 26]) t.rect(x, 11, 2, 4, p.metal[1]);
  return t.outline();
}
function lamp(p) {
  const t = new Img(16, 32);
  t.rect(7, 8, 2, 23, (x) => (x === 7 ? p.metal[2] : p.metal[0]));
  t.rect(4, 2, 8, 6, (x, y) => (y === 2 ? p.metal[1] : '#ffe9a4'));
  t.rect(5, 29, 6, 2, p.metal[1]);
  return t.outline();
}
function pirogue(p, color) {
  const t = new Img(48, 16);
  for (let x = 2; x < 46; x++) {
    const k = Math.abs(x - 24) / 22, top = 5 + Math.round(k * k * 3), bot = 12 - Math.round(k * k * 4);
    for (let y = top; y <= bot; y++) t.set(x, y, y === top ? '#ffffff' : y < top + 2 ? color : y === bot ? mix(color, '#000', 0.5) : mix(color, '#000', 0.25));
    if (y0in(x)) t.set(x, top + 1, p.wood[2]);
  }
  t.rect(14, 7, 20, 2, p.wood[1]);
  return t.outline();
  function y0in(x) { return x > 8 && x < 40 && x % 6 === 0; }
}
function flowerPot(p, c) {
  const t = new Img(16, 16);
  t.rect(5, 10, 6, 5, (x) => (x < 7 ? '#e07a4a' : '#b0502c'));
  t.ball(8, 7, 4, 3, p.leaf);
  for (const [x, y] of [[6, 6], [9, 5], [10, 8]]) t.set(x, y, c);
  return t.outline();
}
function well(p) {
  const t = new Img(32, 32);
  t.ball(16, 22, 11, 7, p.stone);
  t.ball(16, 21, 7, 4, ['#0a1020', '#14203a', '#1c3050', '#2c4a70']);
  for (const x of [5, 25]) t.rect(x, 4, 2, 18, p.wood[1]);
  t.rect(4, 3, 24, 2, p.wood[2]);
  t.line(16, 5, 16, 14, '#c8b080');
  return t.outline();
}
function bike(p, dir) {
  const t = new Img(32, 32);
  const fr = '#d23a26', tire = '#1a1a22';
  if (dir === 'left' || dir === 'right') {
    for (const cx of [8, 23]) for (let a = 0; a < 24; a++) t.set(cx + Math.cos(a / 3.82) * 5, 22 + Math.sin(a / 3.82) * 5, tire);
    t.line(8, 22, 15, 16, fr); t.line(15, 16, 23, 22, fr); t.line(13, 13, 15, 22, fr); t.line(10, 15, 21, 15, fr);
    t.rect(11, 12, 4, 1, '#3a2a20'); t.line(21, 15, 22, 11, p.metal[2]); t.rect(20, 10, 4, 1, p.metal[1]);
  } else {
    t.rect(15, 14, 2, 14, tire); t.rect(15, 18, 2, 4, fr); t.rect(10, 13, 12, 1, p.metal[1]);
  }
  const out = t.outline(0.5);
  return dir === 'left' ? flipImg(out) : out;
}
function bus(p, dir, ramp) {
  const side = dir === 'left' || dir === 'right';
  const t = new Img(side ? 64 : 32, side ? 32 : 64);
  if (side) {
    shadow(t, 32, 29, 30, 2);
    t.rect(2, 4, 60, 22, (x, y) => (y < 6 ? ramp[3] : y > 20 ? ramp[0] : y === 14 ? '#ffffff' : ramp[y < 14 ? 2 : 1]));
    for (let x = 8; x < 56; x += 8) t.rect(x, 7, 6, 6, (X, Y) => (Y === 7 ? '#c8e4f8' : '#3a5a88'));
    t.rect(54, 7, 7, 13, '#3a5a88'); t.rect(56, 8, 3, 4, '#c8e4f8');
    t.rect(46, 14, 6, 11, '#1a2234');
    for (const cx of [14, 50]) t.ball(cx, 26, 4, 4, ['#0a0a10', '#1a1a22', '#3a3a44', '#8a8a94']);
    t.rect(60, 18, 2, 3, '#ffe9a4');
  } else {
    shadow(t, 16, 61, 14, 2);
    t.rect(2, 2, 28, 58, (x, y) => (x < 4 ? ramp[3] : x > 27 ? ramp[0] : y % 12 === 0 ? ramp[1] : ramp[2]));
    t.rect(5, dir === 'down' ? 50 : 4, 22, 7, '#3a5a88');
    t.rect(6, dir === 'down' ? 51 : 5, 8, 2, '#c8e4f8');
    t.rect(4, 26, 24, 2, '#ffffff');
    if (dir === 'down') { t.rect(4, 58, 4, 2, '#ffe9a4'); t.rect(24, 58, 4, 2, '#ffe9a4'); }
  }
  const out = t.outline(0.6);
  return dir === 'left' ? flipImg(out) : out;
}
function flipImg(src) {
  const t = new Img(src.w, src.h);
  t.blit(src, 0, 0, true);
  return t;
}
function shadowDecal() {
  const t = new Img(16, 16);
  for (let y = -2; y <= 2; y++) for (let x = -6; x <= 6; x++) if ((x * x) / 36 + (y * y) / 4 <= 1) t.set(8 + x, 13 + y, '#0f1a14', 80);
  return t;
}

// --- critters (2 frames, 16x16) -------------------------------------------
const DODO = [
  '................', '......ggg.......', '.....gGggg......', '.....gegggyy....', '....gggggyyyy...', '....ggggg.yyy...',
  '...wgggggg......', '..wwggggggg.....', '.wwgggggggg.....', '.wwggggggggg....', '..wggggggGGg....', '...gggggGGg.....',
  '....gGGGGg......', '.....y..y.......', '....yy..yy......',
];
const TORTOISE = [
  '................', '................', '................', '.....sSssSs.....', '...ssSSssSSss...', '..sSssSSSSssSs..',
  '..ssSSssssSSsskk', '..SSSSSSSSSSSSke', '.kSSSSSSSSSSSkkk', '.kk.kk....kk.kk.',
];
const CRAB = [
  '................', '................', '..r..........r..', '.rr..e....e..rr.', '.rr..e....e..rr.', '..rrrrrrrrrrrr..',
  '...rRRRRRRRRr...', '..rRrrrrrrrrRr..', '.r.rRRRRRRRRr.r.', 'r..r.r....r.r..r',
];
const FODY = ['................', '................', '.......rrr......', '......rrerrk....', '.....rrrrrr.....', '....rrrrrr......', '...bbrrrr.......', '..bb..y.y.......'];
function critter(rows, map, f) {
  const t = new Img(16, 16);
  t.template(rows, map, 0, (16 - rows.length) + (f ? -1 : 0));
  return t.outline();
}

export function objects(p) {
  const L = [];
  const add = (o) => L.push(o);
  add(obj('palm', [0, 1].map((s) => F.palm(p, s)), [24, 62], foot(48, 64, 1), { fps: 1.5 }));
  add(obj('palm_lean', [0, 1].map((s) => F.palm(p, s, 1)), [24, 62], foot(48, 64, 1), { fps: 1.5 }));
  add(obj('palm_lean_left', [0, 1].map((s) => flipImg(F.palm(p, s, 1))), [24, 62], foot(48, 64, 1), { fps: 1.5 }));
  add(obj('flamboyant', F.flamboyant(p), [32, 46], foot(64, 48, 1)));
  add(obj('mango_tree', F.bigTree(p, { seed: 3, fruit: { n: 9, c: [p.flame[1], p.wallYellow[2], p.wallYellow[3]] } }), [24, 46], foot(48, 48, 1)));
  add(obj('forest_tree', F.bigTree(p, { seed: 7, ramp: p.leaf.map((c) => mix(c, '#0c3a3a', 0.2)), rx: 17, ry: 17, cy: 19 }), [24, 46], foot(48, 48, 1)));
  add(obj('litchi_tree', F.bigTree(p, { seed: 11, rx: 19, ry: 14, fruit: { n: 14, c: [p.flame[0], p.pink[1], p.pink[3]] } }), [24, 46], foot(48, 48, 1)));
  add(obj('filao', F.filao(p), [16, 46], foot(32, 48, 1)));
  add(obj('banana', F.banana(p, 2), [16, 30], foot(32, 32, 1)));
  add(obj('banana_b', flipImg(F.banana(p, 5)), [16, 30], foot(32, 32, 1)));
  add(obj('mangrove', F.mangrove(p), [16, 30], foot(32, 32, 2)));
  add(obj('bush', F.bush(p, null, 1), [8, 14], foot(16, 16, 1)));
  add(obj('bush_hibiscus', F.bush(p, p.flame, 2), [8, 14], foot(16, 16, 1)));
  add(obj('bush_bougainvillea', F.bush(p, p.pink, 3), [8, 14], foot(16, 16, 1)));
  add(obj('bush_tea', F.bush(p, null, 4, p.tea), [8, 14], foot(16, 16, 1)));
  add(obj('rock', rock(p, 16, 16), [8, 14], foot(16, 16, 1)));
  add(obj('boulder', rock(p, 32, 32), [16, 30], foot(32, 32, 2)));
  add(obj('red_rock', rock(p, 16, 16, p.cliff), [8, 14], foot(16, 16, 1)));
  add(obj('sea_rock', [0, 1, 2, 3].map((f) => seaRock(p, f)), [16, 30], foot(32, 32, 2), { fps: 3 }));
  add(obj('house_red', creoleHouse(p, { wall: p.white, roof: p.roofRed, shutter: p.shutterBlue }), [32, 62], foot(64, 64, 4, 3)));
  add(obj('house_teal', creoleHouse(p, { wall: p.wallMint, roof: p.roofTeal, shutter: p.shutterGreen }), [32, 62], foot(64, 64, 4, 3)));
  add(obj('house_pink', creoleHouse(p, { wall: p.wallPink, roof: p.roofRed, shutter: p.shutterBlue }), [32, 62], foot(64, 64, 4, 3)));
  add(obj('house_blue', creoleHouse(p, { wall: p.wallBlue, roof: p.roofGrey, shutter: p.shutterBlue }), [32, 62], foot(64, 64, 4, 3)));
  add(obj('boutik', boutik(p), [32, 62], foot(64, 64, 4, 3)));
  add(obj('tin_hut', tinHut(p), [24, 46], foot(48, 48, 3, 2)));
  add(obj('chapel', chapel(p), [32, 78], foot(64, 80, 4, 3)));
  add(obj('shop_town', shopfront(p, p.wallYellow, '#2c8a50'), [32, 62], foot(64, 64, 4, 2)));
  add(obj('shop_city', shopfront(p, p.stone, '#d23a26'), [32, 62], foot(64, 64, 4, 2)));
  add(obj('bus_stop', busStop(p), [16, 30], null));
  add(obj('town_pharmacy', gableHouse(p, p.roofRed, ICONS.potion), [32, 62], foot(64, 64, 4, 2)));
  add(obj('town_cafe', gableHouse(p, p.shutterGreen, ICONS.cup), [32, 62], foot(64, 64, 4, 2)));
  add(obj('town_bus_office', gableHouse(p, p.busBlue, ICONS.bus), [32, 62], foot(64, 64, 4, 2)));
  add(obj('town_fishmonger', gableHouse(p, p.roofTeal, ICONS.fish), [32, 62], foot(64, 64, 4, 2)));
  add(obj('town_house_violet', gableHouse(p, ['#3a2a6a', '#5a44a0', '#8a6ad0', '#b49af0'], ICONS.cup.map(() => '........')), [32, 62], foot(64, 64, 4, 2)));
  add(obj('stall_fruit', marketStall(p, '#e8483a', [p.wallYellow, p.flame, p.cane]), [16, 30], foot(32, 32, 2)));
  add(obj('stall_fish', marketStall(p, '#2c56a0', [p.white, p.metal]), [16, 30], foot(32, 32, 2)));
  add(obj('sign', sign(p), [8, 14], foot(16, 16, 1)));
  add(obj('fence_h', fence(p, false), [8, 14], foot(16, 16, 1)));
  add(obj('fence_v', fence(p, true), [8, 15], foot(16, 16, 1)));
  add(obj('crate', crate(p), [8, 14], foot(16, 16, 1)));
  add(obj('barrel', barrel(p), [8, 14], foot(16, 16, 1)));
  add(obj('bench', bench(p), [16, 14], foot(32, 16, 2)));
  add(obj('lamp', lamp(p), [8, 30], foot(16, 32, 1)));
  add(obj('well', well(p), [16, 30], foot(32, 32, 2)));
  add(obj('flower_pot', flowerPot(p, p.flame[2]), [8, 14], foot(16, 16, 1)));
  add(obj('pirogue_red', pirogue(p, '#d23a26'), [24, 13], foot(48, 16, 3)));
  add(obj('pirogue_blue', pirogue(p, '#2c7bd0'), [24, 13], foot(48, 16, 3)));
  for (const d of ['down', 'up', 'left', 'right']) {
    const side = d === 'left' || d === 'right';
    add(obj(`bus_${d}`, bus(p, d, p.busBlue), side ? [32, 29] : [16, 61], side ? { x: 0, y: 16, w: 64, h: 16 } : { x: 0, y: 16, w: 32, h: 48 }));
  }
  for (const d of ['down', 'up', 'left', 'right']) add(obj(`bike_${d}`, bike(p, d), [16, 28], null));
  add(obj('shadow', shadowDecal(), [8, 13], null, { layer: 'ground' }));
  const cm = (m) => [0, 1].map((f) => critter(m.rows, m.map, f));
  add(obj('dodo', cm({ rows: DODO, map: { g: '#8a8494', G: '#5a5464', w: '#f2f2f2', e: '#1a1010', y: '#e8c43a' } }), [8, 15], null, { fps: 2 }));
  add(obj('tortoise', cm({ rows: TORTOISE, map: { s: '#7a6a3a', S: '#4a3e22', k: '#9a8a6a', e: '#1a1010' } }), [8, 15], null, { fps: 2 }));
  add(obj('crab', cm({ rows: CRAB, map: { r: '#e8483a', R: '#a82a24', e: '#1a1010' } }), [8, 15], null, { fps: 3 }));
  add(obj('fody', cm({ rows: FODY, map: { r: '#e0302a', e: '#1a1010', k: '#3a2a20', b: '#6a5a3a', y: '#d0a040' } }), [8, 15], null, { fps: 3 }));
  return L;
}
