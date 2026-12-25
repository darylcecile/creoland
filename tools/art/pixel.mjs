// Minimal pixel canvas and drawing primitives for deterministic sprite generation.
const cache = new Map();
export function rgb(hex) {
  let v = cache.get(hex);
  if (!v) {
    const n = parseInt(hex.slice(1), 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    cache.set(hex, v);
  }
  return v;
}
export function hex([r, g, b]) {
  return '#' + [r, g, b].map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('');
}
export function mix(a, b, t) {
  const A = rgb(a), B = rgb(b);
  return hex(A.map((c, i) => c + (B[i] - c) * t));
}

/** Tile-periodic integer hash in [0,1). */
export function hash(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class Img {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  set(x, y, c, a = 255) {
    x = Math.round(x); y = Math.round(y);
    if (c == null || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, [r, g, b] = rgb(c);
    this.d[i] = r; this.d[i + 1] = g; this.d[i + 2] = b; this.d[i + 3] = a;
  }
  alpha(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.d[(y * this.w + x) * 4 + 3];
  }
  get(x, y) {
    if (!this.alpha(x, y)) return null;
    const i = (y * this.w + x) * 4;
    return hex([this.d[i], this.d[i + 1], this.d[i + 2]]);
  }
  fill(fn) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.set(x, y, fn(x, y));
  }
  rect(x0, y0, w, h, c) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c);
  }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }
  /** Lit sphere/ellipse using a 4-step ramp, dithered at band edges. */
  ball(cx, cy, rx, ry, ramp, light = [-0.55, -0.75]) {
    ry ??= rx;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny;
        if (d > 1) continue;
        const l = nx * light[0] + ny * light[1] + (1 - d) * 0.35;
        const dither = ((x + y) & 1) * 0.12 - 0.06;
        const v = l + dither;
        this.set(x, y, ramp[v > 0.62 ? 3 : v > 0.2 ? 2 : v > -0.3 ? 1 : 0]);
      }
  }
  blit(src, dx, dy, flip = false) {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const sx = flip ? src.w - 1 - x : x, a = src.alpha(sx, y);
        if (a) this.set(dx + x, dy + y, src.get(sx, y), a);
      }
  }
  /** Selective dark outline around opaque pixels (GBA/DS style). */
  outline(strength = 0.72, tint = '#120c1c') {
    const out = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.alpha(x, y)) continue;
        for (const [ox, oy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          if (this.alpha(x + ox, y + oy) === 255) {
            out.push([x, y, mix(this.get(x + ox, y + oy), tint, strength)]);
            break;
          }
        }
      }
    for (const [x, y, c] of out) this.set(x, y, c);
    return this;
  }
  /** Paint ASCII template rows; '.' or ' ' are transparent. */
  template(rows, map, dx = 0, dy = 0, flip = false) {
    rows.forEach((row, y) => {
      const r = row.padEnd(this.w, '.');
      for (let x = 0; x < r.length; x++) {
        const ch = flip ? r[r.length - 1 - x] : r[x];
        if (ch !== '.' && ch !== ' ' && map[ch]) this.set(dx + x, dy + y, map[ch]);
      }
    });
    return this;
  }
}
