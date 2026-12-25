// Builds public/heritage/island.png: 12 Mauritian heritage props, 64x64 cells, 4 columns.
// Anchor of every cell is bottom-centre (32,64). Usage: node tools/heritage/build.mjs [previewPath]
import { mkdirSync, writeFileSync } from 'node:fs';
import { Img, mix } from '../art/pixel.mjs';
import { encodePng } from '../art/png.mjs';

const CELL = 64, COLS = 4, ROWS = 3;
const INK = '#2a1622';

// Ramps are dark -> light, lit from top-left.
const C = {
  coral: ['#7a1418', '#b8222a', '#e03a36', '#ff7a66'],
  mint: ['#7cbca6', '#ade2cc', '#d0f4e2', '#eefcf4'],
  teal: ['#0e5a7e', '#1c96bc', '#5ad8e8'],
  white: ['#b9c4c8', '#dfe8ea', '#f6fbf8'],
  basalt: ['#3a3a44', '#5c5c68', '#8a8a96'],
  wood: ['#5a3420', '#8a5530', '#b87a44', '#dca46a'],
  straw: ['#8c6a34', '#c09850', '#e2c27a', '#f4e0a4'],
  leaf: ['#1c6a2e', '#29a629', '#40cf43', '#8ef070'],
  blue: ['#123a86', '#1a5cc0', '#2f86e0', '#7fc0f4'],
  red: ['#7e1c22', '#c02a30', '#ea4a40', '#ff8a70'],
  yellow: ['#b88a10', '#f2c420', '#ffe46a'],
  steel: ['#4a5060', '#7c8494', '#b4bcc8', '#e2e8ee'],
  brass: ['#7a5414', '#b88a24', '#e6bc44', '#fff0a0'],
  cream: ['#c8b48a', '#eadcb4', '#fbf2d6'],
};

function newCell() { return new Img(CELL, CELL); }

function ellipse(img, cx, cy, rx, ry, color) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny <= 1) img.set(x, y, typeof color === 'function' ? color(x, y, nx, ny) : color);
    }
}

/** Soft ground shadow drawn only under transparent pixels, so it never covers the sprite. */
function shadow(img, cx, cy, rx, ry) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny <= 1 && !img.alpha(x, y)) img.set(x, y, '#1e2a1c', 72);
    }
}

function finish(img, sh) {
  img.outline(0.7, INK);
  if (sh) shadow(img, ...sh);
  return img;
}

// ---------- 0: Creole radio house ----------
function creoleHouse() {
  const s = newCell();
  // Basalt foundation with mortar joints.
  s.rect(5, 55, 54, 6, C.basalt[1]);
  for (let y = 55; y < 61; y++) for (let x = 5; x < 59; x++) {
    const row = y - 55, off = (row >> 1) % 2 ? 3 : 0;
    if (row % 2 === 1) s.set(x, y, C.basalt[0]);
    else if ((x + off) % 6 === 0) s.set(x, y, C.basalt[0]);
    else if ((x + off) % 6 === 1 && row === 0) s.set(x, y, C.basalt[2]);
  }
  // Front steps.
  s.rect(26, 58, 12, 2, C.basalt[2]); s.rect(25, 60, 14, 2, C.basalt[1]); s.rect(25, 60, 14, 1, C.basalt[2]);
  // Weatherboard wall.
  s.rect(7, 35, 50, 20, C.mint[1]);
  for (let y = 35; y < 55; y++) {
    if ((y - 35) % 3 === 2) s.rect(7, y, 50, 1, C.mint[0]);
    else if ((y - 35) % 3 === 0) s.rect(7, y, 50, 1, C.mint[2]);
  }
  s.rect(7, 35, 50, 2, C.mint[0]); // shade under veranda roof
  // Door with fanlight.
  s.rect(27, 40, 10, 15, C.white[1]);
  s.rect(28, 42, 8, 13, C.yellow[1]);
  s.rect(28, 42, 1, 13, C.yellow[2]); s.rect(31, 42, 2, 13, C.yellow[0]);
  for (let y = 45; y < 55; y += 3) { s.rect(29, y, 2, 1, C.yellow[0]); s.rect(33, y, 3, 1, C.yellow[0]); }
  s.rect(28, 40, 8, 2, C.teal[2]); s.set(31, 40, C.white[2]); s.set(32, 40, C.white[2]);
  s.set(30, 49, C.brass[3]); s.set(33, 49, C.brass[3]);
  // Shuttered windows.
  for (const wx of [11, 44]) {
    s.rect(wx - 1, 39, 11, 11, C.white[1]);
    s.rect(wx, 40, 9, 9, C.teal[1]);
    s.rect(wx + 4, 40, 1, 9, C.teal[0]);
    for (let y = 41; y < 49; y += 2) { s.rect(wx, y, 4, 1, C.teal[0]); s.rect(wx + 5, y, 4, 1, C.teal[0]); }
    s.rect(wx, 40, 9, 1, C.teal[2]); s.rect(wx - 1, 50, 11, 1, C.white[0]);
    s.rect(wx - 2, 51, 13, 1, C.white[2]);
  }
  // Veranda: posts, balustrade, lambrequin trim.
  for (const px of [6, 18, 45, 57]) {
    s.rect(px, 36, 2, 19, C.white[2]); s.rect(px + 1, 36, 1, 19, C.white[0]);
    s.rect(px - 1, 53, 4, 2, C.white[1]);
  }
  for (const [a, b] of [[8, 18], [47, 57]]) {
    s.rect(a, 47, b - a, 1, C.white[2]); s.rect(a, 54, b - a, 1, C.white[1]);
    for (let x = a + 1; x < b; x += 2) s.rect(x, 48, 1, 6, C.white[1]);
  }
  // Veranda roof (lean-to) with corrugation.
  for (let y = 29; y < 34; y++) for (let x = 3; x < 61; x++) {
    const r = x % 2 ? C.coral[1] : C.coral[2];
    s.set(x, y, y === 29 ? C.coral[3] : y === 33 ? C.coral[0] : r);
  }
  s.rect(3, 34, 58, 1, C.white[2]);
  // Lambrequins: repeating drop-and-hole fretwork.
  for (let x = 3; x < 61; x++) {
    const k = (x - 3) % 4;
    s.set(x, 35, C.white[k === 2 ? 0 : 2]);
    if (k !== 2) s.set(x, 36, k === 0 ? C.white[1] : C.white[2]);
    if (k === 0 || k === 1) s.set(x, 37, C.white[1]);
    if (k === 0) s.set(x, 38, C.white[0]);
  }
  // Hipped main roof: lit left hip, front slope, shaded right hip.
  for (let y = 7; y < 29; y++) {
    const t = (y - 7) / 21;
    const l = Math.round(22 - 16 * t), r = Math.round(41 + 16 * t);
    const fl = Math.round(22 - 6 * t), fr = Math.round(41 + 6 * t);
    for (let x = l; x <= r; x++) {
      let c;
      if (x < fl) c = (x + y) % 2 ? C.coral[2] : C.coral[3];
      else if (x > fr) c = (x % 2) ? C.coral[0] : C.coral[1];
      else c = x % 2 ? C.coral[1] : C.coral[2];
      if (x === fl || x === fr) c = x === fl ? C.coral[3] : C.coral[0];
      s.set(x, y, c);
    }
  }
  s.rect(22, 6, 20, 1, C.coral[3]); s.rect(23, 5, 18, 1, C.coral[2]);
  s.rect(6, 28, 52, 1, C.coral[0]);
  // Dormer vent on the front slope.
  s.rect(28, 15, 8, 6, C.white[1]); s.rect(29, 16, 6, 4, C.teal[0]);
  s.rect(29, 17, 6, 1, C.teal[1]); s.rect(29, 19, 6, 1, C.teal[1]);
  s.rect(27, 14, 10, 1, C.coral[3]);
  // Radio aerial on the ridge (yagi mast with stay).
  s.rect(37, 0, 1, 6, C.steel[1]);
  s.rect(34, 1, 7, 1, C.steel[2]); s.rect(35, 3, 5, 1, C.steel[2]);
  s.set(38, 4, C.steel[0]); s.set(39, 5, C.steel[0]);
  // Potted tropical flowers: hibiscus by the steps, bougainvillea at the veranda corners.
  for (const [fx, bloom] of [[22, C.red], [41, C.red], [10, ['#a0206a', '#e040a0', '#ff8ad0', '#ffc0e8']], [53, C.yellow]]) {
    s.rect(fx - 1, 57, 3, 3, '#a8502c'); s.rect(fx - 1, 57, 3, 1, '#d8784a');
    ellipse(s, fx + 0.5, 55, 2.5, 2.2, C.leaf[1]);
    s.set(fx - 1, 54, C.leaf[2]); s.set(fx, 54, bloom[2]); s.set(fx + 1, 55, bloom[1]); s.set(fx, 53, bloom[3] ?? bloom[2]); s.set(fx - 1, 56, bloom[1]);
  }
  // Window boxes with flowers.
  for (const wx of [11, 44]) for (let x = wx; x < wx + 9; x++) s.set(x, 50, x % 2 ? C.red[2] : C.leaf[2]);
  return finish(s, [32, 62, 30, 2]);
}

// ---------- 1 & 10: pirogue ----------
function pirogue(hull, trim, stripe, cargo) {
  const s = newCell();
  const x0 = 11, x1 = 52, mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
  for (let x = x0; x <= x1; x++) {
    const t = (x - mid) / half, tt = t * t;
    const top = 47 - Math.round(4 * tt * tt);
    const inner = Math.max(0, Math.round(5 * Math.sqrt(Math.max(0, 1 - tt * 1.15))));
    const bottom = 59 - Math.round(3 * tt * tt * tt) - (Math.abs(t) > 0.92 ? 3 : 0);
    s.set(x, top, trim[2]);
    for (let y = top + 1; y <= top + inner; y++) s.set(x, y, y === top + 1 ? C.wood[1] : (x % 3 ? C.wood[2] : C.wood[1]));
    const sideTop = top + inner + 1;
    s.set(x, sideTop, trim[1]);
    for (let y = sideTop + 1; y <= bottom; y++) {
      const band = y - sideTop;
      let c = band === 2 ? stripe[2] : hull[y >= bottom - 1 ? 0 : x < mid - 6 ? 2 : 1];
      if (band === 1) c = x < mid ? C.white[2] : C.white[1];
      s.set(x, y, c);
    }
  }
  // Bow and stern posts.
  s.rect(x0, 41, 2, 3, trim[1]); s.rect(x1 - 1, 41, 2, 3, trim[1]);
  s.set(x0, 41, trim[2]); s.set(x1, 41, trim[2]);
  // Bench thwart.
  s.rect(28, 47, 8, 5, C.wood[3]); s.rect(28, 51, 8, 1, C.wood[0]); s.rect(28, 47, 8, 1, '#f0c890');
  // Fishing net heap.
  for (let y = 46; y < 52; y++) for (let x = 15; x < 26; x++) {
    const nx = (x - 20.5) / 5.5, ny = (y - 50) / 3.6;
    if (nx * nx + ny * ny <= 1) s.set(x, y, (x + y) % 2 ? cargo[0] : cargo[1]);
  }
  s.set(17, 47, '#f4f0e0'); s.set(22, 46, '#f4f0e0'); s.set(19, 49, C.red[2]);
  // Woven basket.
  ellipse(s, 42, 49, 4.5, 3, (x, y) => ((x + (y >> 1)) % 2 ? C.straw[1] : C.straw[2]));
  s.rect(38, 46, 9, 1, C.straw[3]); ellipse(s, 42, 46.5, 3, 1, '#6a8ab0');
  s.set(41, 46, '#b8d4ec'); s.set(43, 46, '#b8d4ec');
  // Oar lying across, blade over the gunwale.
  s.line(24, 43, 47, 53, C.wood[3]);
  s.line(25, 43, 48, 53, C.wood[1]);
  s.rect(47, 52, 5, 3, C.wood[2]); s.rect(47, 52, 5, 1, C.wood[3]);
  return finish(s, [32, 61, 21, 2.6]);
}

// ---------- 2: séga circle ----------
function sega() {
  const s = newCell();
  // Pandanus mat with diamond weave and red border.
  for (let y = 48; y < 62; y++) for (let x = 12; x < 52; x++) {
    const inset = Math.round((61 - y) * 0.15);
    if (x < 12 + inset || x > 51 - inset) continue;
    const edge = y === 48 || y === 61 || x === 12 + inset || x === 51 - inset;
    const d = (Math.abs((x % 8) - 4) + Math.abs((y % 6) - 3)) % 5;
    s.set(x, y, edge ? C.red[1] : d === 0 ? C.red[2] : d === 2 ? C.leaf[1] : (x + y) % 2 ? C.straw[2] : C.straw[3]);
  }
  // Ravann leaning back: goatskin over a timber frame.
  ellipse(s, 23, 47, 9, 9.5, C.wood[1]);
  ellipse(s, 23, 47, 7.8, 8.3, (x, y, nx, ny) => (nx * -0.6 + ny * -0.7 > 0.35 ? C.cream[2] : nx + ny > 0.8 ? C.cream[0] : C.cream[1]));
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    s.set(23 + Math.round(Math.cos(ang) * 8.6), 47 + Math.round(Math.sin(ang) * 9), C.brass[2]);
  }
  s.set(20, 43, '#fffbe8'); s.set(21, 42, '#fffbe8'); s.set(19, 44, C.cream[2]);
  s.rect(20, 56, 7, 2, C.wood[0]);
  // Maravann: rattle box of sugarcane stalks.
  s.rect(35, 51, 12, 7, C.straw[1]);
  for (let x = 35; x < 47; x++) {
    s.set(x, 51, C.straw[3]);
    if (x % 2) s.rect(x, 52, 1, 5, C.straw[2]);
  }
  s.rect(35, 54, 12, 1, C.leaf[0]); s.rect(35, 57, 12, 1, C.straw[0]);
  s.set(40, 53, C.red[2]); s.set(43, 55, C.yellow[2]);
  // Triangle and striker.
  s.line(43, 38, 38, 47, C.steel[3]); s.line(43, 38, 48, 47, C.steel[1]);
  s.line(39, 47, 47, 47, C.steel[2]);
  s.set(43, 37, C.red[2]); s.set(43, 36, C.red[2]);
  s.line(49, 44, 52, 50, C.steel[2]);
  return finish(s, [32, 62, 21, 1.5]);
}

// ---------- 3: Mauritius flag ----------
function flag() {
  const s = newCell();
  const official = ['#ea2839', '#1a206d', '#ffd500', '#00a551'];
  const shade = ['#b01828', '#10144c', '#d8a800', '#007a3c'];
  const light = ['#ff6c70', '#3a46a8', '#fff07a', '#3ad27a'];
  for (let x = 32; x < 51; x++) {
    const wave = Math.round(Math.sin((x - 32) / 3.2) * 1.2);
    for (let i = 0; i < 16; i++) {
      const b = i >> 2, y = 28 + i + wave;
      const crest = Math.sin((x - 32) / 3.2 + 1.2);
      s.set(x, y, crest > 0.6 ? light[b] : crest < -0.6 ? shade[b] : official[b]);
    }
  }
  // Pole and finial.
  s.rect(30, 27, 2, 31, C.steel[2]); s.rect(31, 27, 1, 31, C.steel[0]);
  s.rect(30, 25, 2, 2, C.brass[2]); s.set(30, 25, C.brass[3]);
  // Flower bed: Trochetia bells and anthurium-red blooms.
  ellipse(s, 31, 59, 11, 3.6, C.leaf[1]);
  for (let x = 21; x < 42; x++) if ((x * 7) % 3 === 0) s.set(x, 56 + (x % 2), C.leaf[2]);
  const blooms = [[23, 57, C.red], [27, 55, C.yellow], [35, 55, C.red], [39, 58, C.yellow], [26, 60, C.red], [33, 61, '#ff9ad0'], [37, 60, C.red]];
  for (const [x, y, col] of blooms) {
    const c = Array.isArray(col) ? col : [col, col, col];
    s.set(x, y, c[1]); s.set(x + 1, y, c[1]); s.set(x, y + 1, c[0]); s.set(x + 1, y - 1, c[2] ?? c[1]);
  }
  return finish(s, [31, 62, 12, 1.5]);
}

// ---------- 4: dholl puri cart ----------
function dhollPuri() {
  const s = newCell();
  // Awning, striped, scalloped.
  for (let y = 22; y < 30; y++) for (let x = 12 + (29 - y) % 1; x < 52; x++) {
    const stripe = Math.floor((x - 12) / 4) % 2;
    s.set(x, y, stripe ? (y < 24 ? C.yellow[2] : C.yellow[1]) : (y < 24 ? C.red[3] : C.red[2]));
  }
  for (let x = 12; x < 52; x++) if ((x - 12) % 4 < 2) s.set(x, 30, Math.floor((x - 12) / 4) % 2 ? C.yellow[0] : C.red[1]);
  s.rect(12, 22, 40, 1, '#fff4d0');
  // Poles.
  for (const px of [15, 47]) s.rect(px, 31, 1, 13, C.wood[2]);
  // Cart body: painted wooden box.
  s.rect(13, 43, 38, 11, C.blue[2]);
  s.rect(13, 43, 38, 2, C.wood[3]); s.rect(13, 45, 38, 1, C.wood[1]);
  for (let x = 16; x < 49; x += 8) s.rect(x, 47, 5, 4, C.blue[1]);
  for (let x = 17; x < 49; x += 8) s.set(x, 48, C.yellow[2]);
  s.rect(13, 53, 38, 1, C.blue[0]);
  // Tawa griddle with stacked puris and a curry pot.
  ellipse(s, 23, 41.5, 7, 2.5, C.steel[0]);
  ellipse(s, 23, 41, 6, 1.8, '#2c2c34');
  for (let i = 0; i < 4; i++) ellipse(s, 22 + i * 0.3, 40.5 - i, 4, 1.2, i % 2 ? C.straw[2] : C.straw[3]);
  s.set(20, 37, C.straw[1]); s.set(24, 38, C.wood[3]);
  s.rect(35, 36, 9, 6, C.brass[1]); s.rect(35, 36, 9, 1, C.brass[3]); s.rect(36, 37, 7, 1, '#d8a020');
  s.rect(35, 41, 9, 1, C.brass[0]); s.set(36, 38, C.brass[3]);
  s.rect(45, 39, 4, 3, C.leaf[2]); s.rect(45, 39, 4, 1, C.leaf[3]); // chutney bowl
  // Wheels.
  for (const wx of [20, 44]) {
    ellipse(s, wx, 56, 4.5, 4.5, C.wood[0]);
    ellipse(s, wx, 56, 3, 3, C.wood[2]);
    s.line(wx - 3, 56, wx + 3, 56, C.wood[0]); s.line(wx, 53, wx, 59, C.wood[0]);
    s.set(wx, 56, C.steel[3]);
  }
  s.rect(8, 46, 6, 1, C.wood[2]); s.rect(7, 45, 2, 3, C.wood[3]); // push handle
  return finish(s, [32, 61, 21, 2.2]);
}

// ---------- 5: fruit bazar ----------
function banana(s, x, y, flip = false) {
  const d = flip ? -1 : 1;
  for (let i = 0; i < 4; i++) {
    s.line(x + d * i, y + i, x + d * (i + 3), y + i - 3 + 4, i % 2 ? C.yellow[1] : C.yellow[2]);
  }
  s.set(x, y - 1, C.leaf[0]); s.set(x + d, y - 1, C.wood[0]);
}
function pineapple(s, x, y) {
  s.set(x, y - 6, C.leaf[2]); s.set(x - 1, y - 5, C.leaf[1]); s.set(x + 1, y - 5, C.leaf[3]); s.set(x, y - 5, C.leaf[2]);
  s.set(x - 2, y - 4, C.leaf[1]); s.set(x + 2, y - 4, C.leaf[2]); s.set(x, y - 4, C.leaf[1]);
  for (let yy = y - 3; yy <= y + 1; yy++) for (let xx = x - 2; xx <= x + 2; xx++) {
    if ((yy === y - 3 || yy === y + 1) && Math.abs(xx - x) === 2) continue;
    s.set(xx, yy, (xx + yy) % 2 ? '#e8a030' : '#c87818');
  }
  s.set(x - 1, y - 2, C.yellow[2]);
}
function fruitBazar() {
  const s = newCell();
  // Canvas awning, green and white.
  for (let y = 24; y < 31; y++) for (let x = 8; x < 56; x++) {
    const st = Math.floor((x - 8) / 4) % 2;
    s.set(x, y, st ? C.white[y < 26 ? 2 : 1] : C.leaf[y < 26 ? 2 : 1]);
  }
  for (let x = 8; x < 56; x++) if ((x - 8) % 4 !== 3) s.set(x, 31, Math.floor((x - 8) / 4) % 2 ? C.white[0] : C.leaf[0]);
  for (const px of [10, 53]) s.rect(px, 32, 2, 26, C.wood[1]);
  // Hanging banana hands.
  banana(s, 18, 33); banana(s, 44, 33, true);
  s.rect(18, 32, 1, 1, C.wood[0]); s.rect(44, 32, 1, 1, C.wood[0]);
  // Trestle table and crates.
  s.rect(9, 47, 46, 3, C.wood[2]); s.rect(9, 47, 46, 1, C.wood[3]); s.rect(9, 49, 46, 1, C.wood[0]);
  for (const lx of [12, 50]) s.rect(lx, 50, 2, 10, C.wood[1]);
  s.rect(15, 51, 34, 8, C.wood[1]);
  for (let x = 15; x < 49; x += 6) { s.rect(x, 51, 5, 3, C.wood[2]); s.rect(x, 55, 5, 3, C.wood[2]); }
  // Produce on the table: pineapples, papaya, banana bunch, lychees.
  pineapple(s, 15, 45); pineapple(s, 21, 44);
  ellipse(s, 29, 44.5, 3.5, 2.5, (x, y, nx, ny) => (nx + ny < -0.4 ? '#ffa040' : nx + ny > 0.6 ? '#2f8a3e' : '#f07c28'));
  ellipse(s, 36, 44, 4, 3, (x, y) => ((x + y) % 3 ? C.yellow[1] : C.yellow[2]));
  s.rect(33, 41, 6, 1, C.leaf[0]);
  for (const [x, y] of [[42, 45], [44, 44], [46, 45], [43, 46], [45, 46], [48, 45]]) { s.set(x, y, C.red[1]); s.set(x, y - 1, C.red[3]); }
  pineapple(s, 51, 45);
  return finish(s, [32, 61, 24, 2]);
}

// ---------- 6: tea weighing table ----------
function teaTable() {
  const s = newCell();
  s.rect(11, 46, 42, 3, C.wood[2]); s.rect(11, 46, 42, 1, C.wood[3]); s.rect(11, 48, 42, 1, C.wood[0]);
  for (const lx of [13, 49]) s.rect(lx, 49, 2, 12, C.wood[1]);
  s.rect(15, 55, 34, 1, C.wood[0]);
  // Tea chest: plywood with metal corner strips and stencil band.
  s.rect(15, 32, 14, 14, C.straw[2]);
  s.rect(15, 32, 14, 3, C.straw[3]); s.rect(15, 35, 14, 1, C.straw[1]);
  for (const cx of [15, 27]) { s.rect(cx, 32, 2, 14, C.steel[2]); s.rect(cx + 1, 32, 1, 14, C.steel[1]); }
  s.rect(19, 39, 6, 1, C.red[1]); s.rect(20, 41, 4, 1, C.leaf[0]); s.rect(21, 38, 2, 1, C.red[1]);
  s.rect(15, 45, 14, 1, C.straw[0]);
  // Brass balance scale: post, beam, two pans.
  s.rect(40, 31, 2, 14, C.brass[1]); s.set(40, 31, C.brass[3]);
  s.rect(37, 44, 8, 2, C.brass[0]); s.rect(37, 44, 8, 1, C.brass[2]);
  s.line(32, 33, 49, 31, C.brass[2]); s.set(41, 30, C.brass[3]);
  for (const [px, py] of [[33, 33], [48, 31]]) {
    s.line(px, py, px - 3, py + 6, C.brass[1]); s.line(px, py, px + 3, py + 6, C.brass[1]);
    s.rect(px - 4, py + 7, 9, 1, C.brass[2]); s.rect(px - 3, py + 8, 7, 1, C.brass[0]);
  }
  // Fresh tea leaf heap on left pan, weights on right.
  ellipse(s, 33, 39, 3.5, 1.8, (x, y) => ((x * 3 + y) % 4 ? C.leaf[1] : C.leaf[3]));
  s.rect(46, 36, 2, 2, C.steel[1]); s.rect(49, 37, 2, 1, C.steel[2]); s.set(46, 36, C.steel[3]);
  // Loose leaves beside a woven tray.
  ellipse(s, 46, 45, 5, 1.5, C.straw[1]);
  s.set(44, 44, C.leaf[2]); s.set(47, 44, C.leaf[1]); s.set(46, 45, C.leaf[3]);
  return finish(s, [32, 61, 22, 2]);
}

// ---------- 7: cane press ----------
function canePress() {
  const s = newCell();
  // Wooden frame base.
  s.rect(20, 52, 26, 7, C.wood[1]); s.rect(20, 52, 26, 1, C.wood[3]); s.rect(20, 58, 26, 1, C.wood[0]);
  s.rect(22, 54, 4, 3, C.wood[2]); s.rect(40, 54, 4, 3, C.wood[2]);
  // Iron frame and two upright rollers.
  s.rect(24, 30, 18, 3, C.steel[1]); s.rect(24, 30, 18, 1, C.steel[3]);
  s.rect(24, 33, 2, 19, C.steel[0]); s.rect(40, 33, 2, 19, C.steel[0]);
  for (const rx of [27, 34]) {
    s.rect(rx, 33, 6, 19, C.steel[2]);
    s.rect(rx, 33, 1, 19, C.steel[3]); s.rect(rx + 4, 33, 2, 19, C.steel[1]);
    for (let y = 35; y < 52; y += 3) s.rect(rx + 1, y, 3, 1, C.steel[1]);
  }
  // Crank wheel.
  for (let y = 21; y <= 29; y++) for (let x = 27; x <= 39; x++) {
    const nx = (x + 0.5 - 33) / 6, ny = (y + 0.5 - 25) / 4, d = nx * nx + ny * ny;
    if (d <= 1 && d > 0.45) s.set(x, y, ny < 0 ? C.red[2] : C.red[1]);
  }
  s.line(28, 25, 38, 25, C.red[0]); s.rect(33, 22, 1, 8, C.red[0]);
  s.rect(32, 26, 2, 4, C.steel[1]); s.set(39, 22, C.wood[3]); s.rect(39, 20, 1, 3, C.wood[2]);
  // Cane bundle leaning on the left, banded.
  for (let i = 0; i < 6; i++) {
    const x = 9 + i * 2;
    s.line(x, 60, x + 7, 30 + i, i % 2 ? '#9a5a8a' : '#c0d860');
    for (let k = 1; k < 5; k++) {
      const t = k / 5;
      s.set(Math.round(x + 7 * t), Math.round(60 - (30 - i) * t), i % 2 ? '#e0b0d0' : '#f0f8b0');
    }
  }
  s.line(10, 47, 22, 47, '#c02a30');
  s.set(16, 30, C.leaf[2]); s.set(17, 29, C.leaf[3]); s.set(15, 29, C.leaf[2]); s.set(20, 31, C.leaf[2]);
  // Glass jug of fresh juice.
  s.rect(48, 47, 7, 10, '#b8e070'); s.rect(48, 47, 7, 3, '#e0f8ff');
  s.rect(48, 47, 1, 10, '#f0fff0'); s.rect(54, 50, 1, 7, '#7aa83a');
  s.rect(55, 50, 2, 4, '#e0f8ff'); s.set(47, 47, '#e0f8ff');
  s.set(50, 52, '#f4ffd0');
  return finish(s, [32, 61, 24, 2]);
}

// ---------- 8: vacoas baskets ----------
function basket(s, cx, top, w, h, fill) {
  for (let y = top; y < top + h; y++) {
    const inset = Math.round(((y - top) / h) * 2);
    for (let x = cx - w + inset; x <= cx + w - inset; x++) {
      const weave = ((x >> 1) + (y >> 1)) % 2;
      s.set(x, y, y === top ? C.straw[3] : weave ? C.straw[1] : C.straw[2]);
    }
  }
  s.rect(cx - w, top + Math.floor(h / 2), 2 * w + 1, 1, C.red[1]);
  s.rect(cx - w + 2, top + h - 1, 2 * w - 3, 1, C.straw[0]);
  fill(cx, top);
}
function vacoasBaskets() {
  const s = newCell();
  basket(s, 21, 46, 9, 13, (cx, top) => {
    for (const [dx, dy] of [[-5, -2], [-2, -3], [1, -2], [4, -3], [-3, -1], [2, -1], [6, -1]]) {
      ellipse(s, cx + dx, top + dy, 2, 1.6, C.red[2]); s.set(cx + dx - 1, top + dy - 1, C.red[3]);
    }
  });
  basket(s, 43, 44, 8, 15, (cx, top) => {
    for (const [dx, dy] of [[-4, -2], [1, -3], [5, -1]]) {
      ellipse(s, cx + dx, top + dy, 3, 2.2, (x, y, nx, ny) => (nx + ny < -0.3 ? '#ffd060' : nx > 0.4 ? '#68a830' : '#f0a030'));
    }
    s.set(cx + 1, top - 6, C.leaf[2]);
  });
  basket(s, 32, 52, 6, 9, (cx, top) => {
    for (let i = -4; i <= 4; i += 2) { s.line(cx + i, top - 1, cx + i + 1, top - 5, C.red[1]); s.set(cx + i + 1, top - 6, C.leaf[2]); }
  });
  s.line(21, 46, 21, 41, C.straw[1]);
  return finish(s, [32, 62, 24, 1.5]);
}

// ---------- 9: harbour community studio ----------
function harbourStudio() {
  const s = newCell();
  // Cut-basalt facade, two storeys.
  for (let y = 18; y < 60; y++) for (let x = 4; x < 60; x++) {
    const row = Math.floor((y - 18) / 4), off = row % 2 ? 4 : 0;
    let c = '#9a9aa6';
    if ((y - 18) % 4 === 3 || (x + off) % 8 === 0) c = C.basalt[1];
    else if ((y - 18) % 4 === 0) c = '#b4b4c0';
    s.set(x, y, c);
  }
  // Blue trim: string course, cornice, quoins.
  s.rect(3, 36, 58, 3, C.blue[2]); s.rect(3, 36, 58, 1, C.blue[3]); s.rect(3, 38, 58, 1, C.blue[0]);
  s.rect(2, 15, 60, 3, C.blue[2]); s.rect(2, 15, 60, 1, C.blue[3]); s.rect(2, 17, 60, 1, C.blue[0]);
  for (const qx of [4, 57]) for (let y = 18; y < 60; y += 4) s.rect(qx, y, 3, 2, C.white[2]);
  // Pediment with clock.
  for (let y = 4; y < 15; y++) {
    const hw = Math.round((y - 4) * 1.6);
    for (let x = 32 - hw; x <= 31 + hw; x++) s.set(x, y, y === 14 ? C.blue[0] : x - (32 - hw) < 1 ? C.white[2] : C.white[1]);
  }
  ellipse(s, 32, 10, 3.5, 3.5, C.blue[1]);
  ellipse(s, 32, 10, 2.6, 2.6, C.cream[2]);
  s.set(31, 8, C.basalt[0]); s.set(31, 9, C.basalt[0]); s.set(32, 10, C.basalt[0]); s.set(31, 10, C.basalt[0]);
  s.rect(31, 2, 2, 2, C.blue[2]); s.set(31, 2, C.blue[3]);
  // Upper floor: arched shuttered windows and wrought-iron balcony.
  for (const wx of [10, 22, 36, 48]) {
    s.rect(wx, 22, 6, 11, C.blue[1]);
    s.rect(wx + 1, 21, 4, 1, C.blue[1]); s.rect(wx + 1, 20, 4, 1, C.white[2]);
    s.rect(wx, 21, 1, 1, C.white[2]); s.rect(wx + 5, 21, 1, 1, C.white[2]);
    for (let y = 23; y < 33; y += 2) s.rect(wx, y, 6, 1, C.blue[0]);
    s.rect(wx + 1, 23, 1, 9, C.blue[3]);
  }
  s.rect(8, 31, 48, 1, C.basalt[0]); s.rect(8, 30, 48, 1, '#d0d4dc');
  s.rect(8, 33, 48, 1, '#2c3a5c');
  for (let x = 8; x < 56; x += 2) s.rect(x, 31, 1, 3, '#2c3a5c');
  for (let x = 9; x < 56; x += 4) s.set(x, 32, C.brass[2]);
  // Ground floor: arcade of three arches with blue doors.
  for (const ax of [10, 27, 44]) {
    s.rect(ax, 43, 10, 16, C.basalt[0]);
    s.rect(ax + 1, 42, 8, 1, C.basalt[0]); s.rect(ax + 2, 41, 6, 1, C.white[2]);
    s.rect(ax, 42, 1, 1, C.white[2]); s.rect(ax + 9, 42, 1, 1, C.white[2]);
    s.rect(ax + 1, 44, 8, 15, C.blue[1]);
    s.rect(ax + 1, 44, 1, 15, C.blue[3]); s.rect(ax + 5, 44, 1, 15, C.blue[0]);
    for (let y = 47; y < 58; y += 4) { s.rect(ax + 2, y, 3, 2, C.blue[2]); s.rect(ax + 6, y, 3, 2, C.blue[2]); }
  }
  s.set(33, 52, C.brass[3]); s.set(34, 52, C.brass[3]);
  // Flagstone apron and planters.
  s.rect(2, 60, 60, 2, C.basalt[2]); s.rect(2, 61, 60, 1, C.basalt[1]);
  for (const px of [23, 41]) {
    s.rect(px - 1, 55, 3, 5, C.white[1]); ellipse(s, px + 0.5, 53.5, 2.5, 2, C.leaf[1]);
    s.set(px, 52, C.leaf[3]); s.set(px + 1, 53, C.red[2]);
  }
  return finish(s, [32, 62, 30, 1.5]);
}

// ---------- 11: painted bus ----------
function bus() {
  const s = newCell();
  const x0 = 2, x1 = 61;
  // Roof plane seen from above.
  s.rect(x0 + 2, 36, x1 - x0 - 3, 4, C.cream[1]); s.rect(x0 + 2, 36, x1 - x0 - 3, 1, C.cream[2]);
  s.rect(x0 + 6, 37, 12, 2, C.steel[2]); s.rect(x0 + 6, 37, 12, 1, C.steel[3]); // roof rack
  // Window band, cream.
  s.rect(x0, 40, x1 - x0 + 1, 8, C.cream[1]);
  for (let wx = x0 + 3; wx < x1 - 8; wx += 7) {
    s.rect(wx, 41, 6, 5, '#3a5a7a'); s.rect(wx, 41, 6, 1, '#7fc0f4'); s.set(wx, 42, '#bfe4ff');
  }
  s.rect(x1 - 6, 41, 6, 6, '#3a5a7a'); s.rect(x1 - 6, 41, 1, 6, '#bfe4ff'); s.rect(x1 - 5, 41, 5, 1, '#7fc0f4');
  // Blue band and red lower body with painted ornament.
  s.rect(x0, 48, x1 - x0 + 1, 2, C.blue[1]); s.rect(x0, 48, x1 - x0 + 1, 1, C.blue[2]);
  s.rect(x0, 50, x1 - x0 + 1, 8, C.red[1]);
  s.rect(x0, 50, x1 - x0 + 1, 1, C.red[2]); s.rect(x0, 57, x1 - x0 + 1, 1, C.red[0]);
  for (let x = x0 + 14; x < x1 - 14; x += 5) {
    s.set(x, 52, C.yellow[2]); s.set(x + 1, 53, C.yellow[1]); s.set(x + 2, 52, C.yellow[2]); s.set(x + 1, 54, C.cream[2]);
  }
  s.rect(x0 + 2, 55, x1 - x0 - 3, 1, C.cream[2]);
  // Door, headlamp, bumper.
  s.rect(x1 - 13, 41, 5, 15, '#2a4060'); s.rect(x1 - 13, 41, 5, 1, '#7fc0f4'); s.rect(x1 - 11, 41, 1, 15, C.steel[1]);
  s.rect(x1 - 1, 51, 2, 2, C.yellow[2]); s.rect(x0, 51, 1, 2, C.red[3]);
  s.rect(x0, 58, x1 - x0 + 1, 1, C.steel[1]);
  // Wheels.
  for (const wx of [12, 50]) {
    ellipse(s, wx, 59, 4.5, 3.6, '#22222a'); ellipse(s, wx, 59, 2, 1.6, C.steel[2]);
    s.set(wx - 1, 58, C.steel[3]);
    s.rect(wx - 5, 55, 11, 1, C.red[0]);
  }
  return finish(s, [32, 62, 31, 1.6]);
}

const RED_HULL = [C.red[0], C.red[1], C.red[2], C.red[3]];
const sprites = [
  creoleHouse(),
  pirogue(C.blue, [C.red[0], C.red[1], C.white[2]], [null, null, C.red[2]], ['#5c8a6a', '#8ab49a']),
  sega(),
  flag(),
  dhollPuri(),
  fruitBazar(),
  teaTable(),
  canePress(),
  vacoasBaskets(),
  harbourStudio(),
  pirogue(RED_HULL, [C.blue[0], C.blue[1], C.cream[2]], [null, null, C.yellow[2]], ['#a08a5c', '#c8b480']),
  bus(),
];

const atlas = new Img(CELL * COLS, CELL * ROWS);
sprites.forEach((img, i) => atlas.blit(img, (i % COLS) * CELL, Math.floor(i / COLS) * CELL));

mkdirSync(new URL('../../public/heritage/', import.meta.url), { recursive: true });
writeFileSync(new URL('../../public/heritage/island.png', import.meta.url), encodePng(atlas.w, atlas.h, atlas.d));

const previewPath = process.argv[2];
if (previewPath) {
  const k = 4, prev = new Img(atlas.w * k, atlas.h * k);
  for (let y = 0; y < prev.h; y++) for (let x = 0; x < prev.w; x++) {
    const ax = Math.floor(x / k), ay = Math.floor(y / k);
    const a = atlas.alpha(ax, ay);
    const bg = ((ax >> 3) + (ay >> 3)) % 2 ? '#a8f04b' : '#9ade48';
    prev.set(x, y, a ? mix(bg, atlas.get(ax, ay), a / 255) : bg);
    if (ax % CELL === 0 || ay % CELL === 0) prev.set(x, y, '#ffffff', 255);
  }
  writeFileSync(previewPath, encodePng(prev.w, prev.h, prev.d));
}
console.log('heritage atlas: 256x192, 12 sprites');
