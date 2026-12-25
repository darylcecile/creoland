// Hand-tuned vegetation: lobed leaf crowns, gnarled trunks, arching palm fronds.
import { Img, hash, mix } from './pixel.mjs';
import { adjust } from './palettes.mjs';

const OUTLINE = '#06201f';

/** 5-step foliage ramp: deep jade-teal shadow -> fresh lime/yellow top. Derived from a season ramp. */
export function leafRamp(r, vivid = 1) {
  return [
    mix(r[0], '#0a3a48', 0.55),
    mix(r[1], '#13866c', 0.5),
    adjust(mix(r[2], '#3ec83a', 0.55), { s: 1.1 * vivid }),
    adjust(mix(r[3], '#a8ee3a', 0.55), { s: 1.1 * vivid }),
    mix(r[3], '#f4ff86', 0.7),
  ];
}
const barkRamp = (t) => [mix(t[0], '#2a1420', 0.3), t[1], t[2], mix(t[3], '#f0c080', 0.25)];
const flowerRamp = (f) => [mix(f[0], '#5a0a2a', 0.3), mix(f[1], '#e0201c', 0.45), mix(f[2], '#ff4a26', 0.45), mix(f[3], '#ff8a3a', 0.4), mix(f[3], '#ffe27a', 0.6)];

export function shadow(img, cx, cy, rx, ry) {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++)
    if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1 && !img.alpha(cx + x, cy + y)) img.set(cx + x, cy + y, '#0b2a26', 100);
}

/** Scatter lobe centres over an ellipse; rows staggered so the crown reads as clustered tufts. */
function lobesFor(cx, cy, rx, ry, r, seed) {
  const L = [];
  for (let y = cy - ry + r * 0.8; y <= cy + ry - r * 0.6; y += r * 1.1) {
    const k = (y - cy) / ry, half = rx * Math.sqrt(Math.max(0, 1 - k * k)) - r * 0.7;
    const n = Math.max(1, Math.round((half * 2) / (r * 1.3)) + 1);
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? cx : cx - half + (2 * half * i) / (n - 1);
      L.push([x + (hash(i, Math.round(y), seed) - 0.5) * 2, y + (hash(i, 7, seed + Math.round(y)) - 0.5) * 2, r * (0.85 + hash(i, 3, seed + Math.round(y)) * 0.35)]);
    }
  }
  return L;
}

/**
 * Paint a crown from lobes. Back (lower) lobes first, front-top lobes last; each lobe gets its own
 * top-left light, a global top-to-bottom value falloff, leafy notched edges and a dark scallop under it.
 */
export function crown(img, lobes, ramp, { cx, cy, ry, seed = 1, tufts = true } = {}) {
  const sorted = [...lobes].sort((a, b) => b[1] - a[1]);
  for (const [lx, ly, r] of sorted) {
    const g = -((ly - cy) / ry) * 0.9;
    for (let y = Math.floor(ly - r - 1); y <= Math.ceil(ly + r + 1); y++)
      for (let x = Math.floor(lx - r - 1); x <= Math.ceil(lx + r + 1); x++) {
        const dx = x + 0.5 - lx, dy = y + 0.5 - ly, a = Math.atan2(dy, dx);
        const notch = hash(Math.round(a * 3), Math.round(lx), seed) > 0.55 ? 0.9 : 0;
        const d = Math.hypot(dx, dy) / (r + notch);
        if (d > 1) continue;
        const nx = dx / r, ny = dy / r;
        let v = -0.55 * nx - 0.85 * ny + (1 - d) * 0.3 + g + 0.2;
        if (d > 0.82 && ny > 0.15) v -= 0.6;
        const idx = v > 0.85 ? 4 : v > 0.3 ? 3 : v > -0.25 ? 2 : v > -0.85 ? 1 : 0;
        img.set(x, y, ramp[idx]);
      }
    // scallop rim just below the lobe on whatever is behind
    for (let t = 0.25; t <= Math.PI - 0.25; t += 0.12) {
      const x = Math.round(lx + Math.cos(t) * (r + 0.6)), y = Math.round(ly + Math.sin(t) * (r + 0.6));
      if (img.alpha(x, y) && img.get(x, y) !== ramp[0]) img.set(x, y, ramp[Math.max(0, ramp.indexOf(img.get(x, y)) - 2)] ?? ramp[0]);
    }
    if (tufts && r >= 3.5) leafTuft(img, lx - r * 0.35, ly - r * 0.45, ramp, g > 0.2 ? 4 : 3);
  }
}

/** Small leaf-spray highlight: a "v" of bright pixels with a darker notch. */
function leafTuft(img, x, y, ramp, top) {
  x = Math.round(x); y = Math.round(y);
  img.set(x, y, ramp[top]); img.set(x + 1, y - 1, ramp[top]); img.set(x - 1, y - 1, ramp[top - 1]);
  img.set(x + 2, y, ramp[top - 1]); img.set(x, y + 1, ramp[top - 2]);
}

/** Thick, flared, slightly twisted trunk with forked limbs reaching into the crown. */
function trunk(img, cx, yTop, yBot, w, bark, seed, limbs = 2) {
  for (let y = yTop; y <= yBot; y++) {
    const k = (y - yTop) / (yBot - yTop), flare = k > 0.7 ? Math.round((k - 0.7) * 10) : 0;
    const sway = Math.round(Math.sin(k * 3 + seed) * 1.2);
    const x0 = cx - w / 2 - flare + sway, x1 = cx + w / 2 - 1 + flare + sway;
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / Math.max(1, x1 - x0);
      let i = u < 0.25 ? 3 : u < 0.55 ? 2 : u < 0.85 ? 1 : 0;
      if (hash(x, y >> 1, seed) > 0.86 && i > 0) i--;
      img.set(x, y, bark[i]);
    }
  }
  for (let b = 0; b < limbs; b++) {
    const dir = b % 2 ? 1 : -1, len = 6 + b * 2;
    for (let s = 0; s < len; s++) {
      const x = cx + dir * s, y = yTop + 2 - s * 0.7 - b * 2;
      img.set(x, y, bark[dir < 0 ? 2 : 1]); img.set(x, y + 1, bark[0]);
      if (s < len / 2) img.set(x, y - 1, bark[dir < 0 ? 3 : 2]);
    }
  }
}

function dot(img, x, y, c) {
  x = Math.round(x); y = Math.round(y);
  img.set(x, y, c[1]); img.set(x + 1, y, c[1]); img.set(x, y + 1, c[0]); img.set(x + 1, y + 1, c[0]); img.set(x, y, c[2]);
}

function fruits(img, cx, cy, rx, ry, n, c, seed) {
  for (let i = 0; i < n; i++) {
    const a = hash(i, 1, seed) * Math.PI * 2, d = 0.25 + Math.sqrt(hash(i, 2, seed)) * 0.65;
    const x = cx + Math.cos(a) * d * rx, y = cy + Math.sin(a) * d * ry + 2;
    if (img.alpha(Math.round(x), Math.round(y)) && img.alpha(Math.round(x) + 1, Math.round(y) + 2)) dot(img, x, y, c);
  }
}

/** Broad round tree, 48x48. Variant shape per seed; optional fruit. */
export function bigTree(p, { seed, ramp = p.leaf, fruit, rx = 21, ry = 15, cy = 18, lobe = 4.2 }) {
  const t = new Img(48, 48), lr = leafRamp(ramp), bark = barkRamp(p.trunk);
  shadow(t, 24, 44, 15, 3);
  trunk(t, 24, cy + 6, 45, 6, bark, seed, 3);
  const lobes = lobesFor(24, cy, rx, ry, lobe, seed);
  crown(t, lobes, lr, { cx: 24, cy, ry, seed });
  if (fruit) fruits(t, 24, cy, rx - 3, ry - 3, fruit.n, fruit.c, seed);
  return t.outline(0.8, OUTLINE);
}

/** Flamboyant: wide flat umbrella of scarlet bloom over a green underskirt, 64x48. */
export function flamboyant(p) {
  const t = new Img(64, 48), lr = leafRamp(p.leaf), fr = flowerRamp(p.flame), bark = barkRamp(p.trunk);
  shadow(t, 32, 44, 22, 3);
  trunk(t, 32, 24, 45, 6, bark, 4, 0);
  for (const [dir, len] of [[-1, 16], [1, 15], [-1, 9], [1, 10]])
    for (let s = 0; s < len; s++) {
      const x = 32 + dir * s, y = 26 - Math.sqrt(s) * 2.2 - (len < 12 ? 2 : 0);
      t.set(x, y, bark[dir < 0 ? 2 : 1]); t.set(x, y + 1, bark[0]); t.set(x + dir, y + 1, bark[1]);
    }
  crown(t, lobesFor(32, 20, 29, 8, 4, 31), lr, { cx: 32, cy: 19, ry: 8, seed: 31 });
  crown(t, lobesFor(32, 14, 27, 10, 3.6, 32).filter((_, i) => hash(i, 4, 32) > 0.14), fr, { cx: 32, cy: 14, ry: 10, seed: 32 });
  for (let i = 0; i < 16; i++) {
    const x = Math.round(8 + hash(i, 1, 5) * 48), y = Math.round(6 + hash(i, 2, 5) * 16);
    if (t.get(x, y) === fr[2] || t.get(x, y) === fr[1]) { t.set(x, y, lr[3]); t.set(x + 1, y, lr[2]); }
  }
  return t.outline(0.8, '#2a0a18');
}

/** One arching frond from (x0,y0) in direction a; leaflets comb back along both sides. */
function frond(t, x0, y0, a, len, lr, droop, rib) {
  const dx = Math.cos(a), dy = Math.sin(a) * 0.45;
  let px = x0, py = y0;
  for (let s = 0; s <= len; s++) {
    const k = s / len, x = x0 + dx * s, y = y0 + dy * s - Math.sin(k * Math.PI) * 2.5 + k * k * droop;
    const tx = x - px || dx, ty = y - py || dy, m = Math.hypot(tx, ty), ux = tx / m, uy = ty / m;
    const wl = Math.round(Math.sin(Math.min(1, k * 1.4) * Math.PI) * 6 * (1 - k * 0.35)) + 1;
    for (const side of [-1, 1]) {
      const nx = -uy * side, ny = ux * side, under = ny > 0;
      for (let l = 1; l <= wl; l++) {
        const fx = x + nx * l - ux * l * 0.6, fy = y + ny * l - uy * l * 0.6 + l * 0.35;
        const tip = l === wl, i = under ? (tip ? 0 : 1) : tip ? 2 : l < 2 ? 4 : 3;
        if (s % 3 === 2 && l > 1 && tip) continue;
        t.set(fx, fy, lr[i]);
      }
    }
    t.set(x, y, k < 0.7 ? rib : lr[3]);
    px = x; py = y;
  }
}

/** Coconut palm, 48x64: thick curving ringed trunk, broad arching frond crown, coconut cluster. */
export function palm(p, sway, lean = 0) {
  const t = new Img(48, 64), lr = leafRamp(p.palm), bark = barkRamp(p.trunk);
  shadow(t, 24, 61, 12, 2);
  const topY = 20, bend = lean ? 9 : 2;
  let tx = 24;
  for (let y = 62; y >= topY; y--) {
    const k = (62 - y) / (62 - topY), x = Math.round(24 + bend * k * k), w = k < 0.12 ? 5 : 4;
    const ring = (y + Math.round(k * 2)) % 4 === 0;
    for (let i = 0; i < w; i++) t.set(x - 2 + i, y, ring ? bark[i === 0 ? 1 : 0] : bark[i === 0 ? 3 : i === 1 ? 2 : i === w - 1 ? 0 : 1]);
    if (ring) t.set(x - 2, y - 1, bark[3]);
    tx = x;
  }
  const cx = tx, cy = topY, rib = mix(p.palm[3], '#e8f070', 0.5);
  const back = [[-2.6, 20, 3], [-0.55, 20, 3], [-1.95, 15, 0], [-1.2, 15, 0]];
  const front = [[-3.1, 21, 8], [0.05, 21, 8], [2.55, 17, 9], [0.6, 17, 9], [1.57, 11, 6]];
  for (const [a, len, droop] of [...back, ...front]) frond(t, cx, cy, a + sway * 0.08, len, lr, droop + sway, rib);
  const nut = ['#3a2410', '#6a4a1c', '#9a7430', '#c8a050'], green = ['#2e5018', '#5a8020', '#8ab030', '#c0d860'];
  t.ball(cx - 2, cy + 3, 2, 2, nut); t.ball(cx + 2, cy + 3, 2, 2, green); t.ball(cx, cy + 5, 2, 2, nut);
  t.set(cx, cy, lr[4]); t.set(cx - 1, cy - 1, lr[4]);
  return t.outline(0.8, OUTLINE);
}

/** Banana: tall paddle leaves with bright midribs, ragged edges, hanging hand of fruit. 32x32. */
export function banana(p, seed) {
  const t = new Img(32, 32), lr = leafRamp(p.leaf), stem = p.cane;
  shadow(t, 16, 29, 8, 2);
  for (let y = 15; y < 30; y++) for (let x = 14; x < 18; x++) t.set(x, y, stem[x === 14 ? 3 : x === 17 ? 0 : 2 - (y % 4 === 0)]);
  const leaves = [[-2.4, 16, 3], [-0.7, 16, 3], [-1.55, 15, -1], [-2.95, 14, 7], [-0.15, 14, 7]];
  for (const [a, len, droop] of leaves) {
    for (let s = 1; s < len; s++) {
      const k = s / len, x = 16 + Math.cos(a) * s, y = 16 + Math.sin(a) * s + k * k * droop;
      const w = Math.round(Math.sin(Math.min(1, k * 1.2) * Math.PI) * 3.4) + 1;
      for (let l = -w; l <= w; l++) {
        if (Math.abs(l) === w && hash(s, l, seed) > 0.6) continue;
        const up = l * Math.cos(a) < 0;
        t.set(x - Math.sin(a) * l, y + Math.cos(a) * l, up ? lr[Math.abs(l) === w ? 2 : 3] : lr[Math.abs(l) === w ? 0 : 1]);
      }
      t.set(x, y, lr[4]);
    }
  }
  t.ball(19, 19, 2, 3, ['#4a6a10', '#7aa820', '#b0d838', '#e8f480']);
  t.set(19, 23, '#6a1a3a'); t.set(19, 24, '#a02a50');
  return t.outline(0.8, OUTLINE);
}

/** Filao (casuarina): drooping wispy blue-green needle tiers, 32x48. */
export function filao(p) {
  const t = new Img(32, 48), lr = leafRamp(p.leaf.map((c) => mix(c, '#1d6a6a', 0.3))), bark = barkRamp(p.trunk);
  shadow(t, 16, 45, 8, 2);
  trunk(t, 16, 34, 46, 3, bark, 2, 0);
  for (let tier = 0; tier < 5; tier++) {
    const y0 = 3 + tier * 7, half = 4 + tier * 2.4;
    for (let i = -half; i <= half; i++) {
      const x = 16 + i, k = Math.abs(i) / half, len = Math.round(5 + (1 - k) * 4 - (hash(i, tier, 9) > 0.6));
      const top = Math.round(y0 + k * k * 4);
      for (let s = 0; s < len; s++) {
        const lit = i < 0 ? 1 : 0, v = s === 0 ? 3 + lit : s < len / 2 ? 2 + lit : (x + s) % 2 ? 1 : 0;
        t.set(x, top + s, lr[v]);
      }
    }
  }
  return t.outline(0.8, OUTLINE);
}

/** Mangrove: arching stilt roots under a dense low crown, 32x32. */
export function mangrove(p) {
  const t = new Img(32, 32), lr = leafRamp(p.leaf.map((c) => mix(c, '#1e4a3a', 0.25))), bark = barkRamp(p.trunk);
  for (const dx of [-9, -5, -1, 3, 7, 10]) {
    for (let s = 0; s <= 10; s++) {
      const k = s / 10, x = 16 + dx * 0.35 + (dx * 0.65) * k, y = 19 + s - Math.sin(k * Math.PI) * 2;
      t.set(x, y, bark[dx < 0 ? 2 : 1]); t.set(x + 1, y, bark[0]);
    }
  }
  crown(t, lobesFor(16, 12, 14, 9, 4.5, 44), lr, { cx: 16, cy: 12, ry: 9, seed: 44 });
  return t.outline(0.8, OUTLINE);
}

/** Leafy shrub 16x16; flowers are 5-pixel blossoms with a bright core. */
export function bush(p, flowers, seed, ramp = p.leaf) {
  const t = new Img(16, 16), lr = leafRamp(ramp);
  shadow(t, 8, 14, 7, 1);
  const lobes = [[8, 10, 4.5], [3.8, 10, 3.4], [12.2, 10, 3.4], [5.5, 6.5, 3.6], [10.5, 6.5, 3.6], [8, 4.6, 3]];
  crown(t, lobes, lr, { cx: 8, cy: 8, ry: 5, seed, tufts: false });
  for (const [x, y] of [[5, 5], [10, 6], [7, 3]]) { t.set(x, y, lr[4]); t.set(x + 1, y - 1, lr[3]); }
  if (flowers) {
    const fr = flowerRamp(flowers);
    for (const [x, y] of [[4, 6], [10, 4], [7, 9], [12, 9], [2, 10], [9, 12]].slice(0, 5 + (seed % 2))) {
      t.set(x, y - 1, fr[3]); t.set(x - 1, y, fr[2]); t.set(x + 1, y, fr[3]); t.set(x, y + 1, fr[1]); t.set(x, y, fr[4]);
    }
  }
  return t.outline(0.8, OUTLINE);
}
