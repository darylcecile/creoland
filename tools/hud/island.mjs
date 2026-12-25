// Procedural pixel-art island map for the Map panel. No dependencies.
// Rebuild: node tools/hud/island.mjs [out.png]  (default public/hud/island.png)
// 288x192 (3:2), opaque, hard pixels. Settlement centres are fixed percentages; see SITES.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const W = 288;
const H = 192;

// Order matters: UI overlays use these exact percentages.
export const SITES = [
  { id: "coconut-cove", x: 24, y: 73, kind: "coast" },
  { id: "cane-crossroads", x: 39, y: 79, kind: "farm" },
  { id: "mangrove-creek", x: 60, y: 75, kind: "river" },
  { id: "ebony-ridge", x: 67, y: 55, kind: "forest" },
  { id: "tea-heights", x: 52, y: 39, kind: "hills" },
  { id: "market-junction", x: 38, y: 47, kind: "town" },
  { id: "harbour-city", x: 29, y: 30, kind: "city" },
];
const px = (s) => [Math.round((s.x / 100) * W), Math.round((s.y / 100) * H)];
const P = Object.fromEntries(SITES.map((s) => [s.id, px(s)]));

const C = {
  deep: "#1f7fd1", sea: "#2f9fe6", shallow: "#3cc9c0", shallow2: "#6fdccf", reef: "#a8eedb",
  foam: "#e9fbf6", sand: "#f4dc9a", sandD: "#e2bf72", grass: "#7ccf4f", grassL: "#9ee05e",
  grassD: "#58ad3e", forest: "#2f8a3c", forestD: "#1d6531", forestL: "#45a84a", trunk: "#5a3a22",
  rock: "#8a6a4e", rockL: "#b08c68", rockD: "#5e4433", peak: "#cdb89a", river: "#3fb6e8",
  riverL: "#9fe3f5", mangrove: "#3b7a3a", mud: "#7d6a3e", field: "#d9c95a", fieldD: "#b5a33c",
  cane: "#9bd45a", tea: "#4fae5c", teaD: "#3a8c48", path: "#f2b233", pathD: "#c77a1f",
  wall: "#fff6dc", wallD: "#d8c9a6", roof: "#e0402f", roofD: "#a82a22", tower: "#c9d4e3",
  towerD: "#8995a8", glass: "#5fc3e4", navy: "#1b2340", dock: "#8a5a32",
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const img = new Array(W * H).fill(C.sea);
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) img[y * W + x] = c; };
const get = (x, y) => img[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];

function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, scale, s) {
  const gx = x / scale, gy = y / scale, x0 = Math.floor(gx), y0 = Math.floor(gy);
  const fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const fbm = (x, y) => noise(x, y, 24, 1) * 0.6 + noise(x, y, 10, 2) * 0.3 + noise(x, y, 4, 3) * 0.1;

// Land field: positive inside. Ellipse with a bulge per settlement so all sit on land.
function land(x, y) {
  const dx = (x - 148) / 104, dy = (y - 100) / 74;
  let v = 1 - Math.sqrt(dx * dx + dy * dy);
  v += (fbm(x, y) - 0.5) * 0.3;
  for (const [sx, sy] of Object.values(P)) {
    const d = Math.hypot(x - sx, y - sy);
    v = Math.max(v, 0.1 - d / 90);
  }
  // Sheltered bays beside the two coastal towns.
  for (const [bx, by, r] of [[50, 146, 14], [70, 40, 13]]) v = Math.min(v, Math.max(-0.09, Math.hypot(x - bx, y - by) / r - 1));
  return v;
}
// Volcanic ridge along Tea Heights -> Ebony Ridge, east of centre.
function ridge(x, y) {
  const ax = 150, ay = 62, bx = 214, by = 96;
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  const d = Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay)));
  return Math.max(0, 1 - d / 22) * (0.75 + 0.5 * noise(x, y, 8, 9));
}

const L = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) L[y * W + x] = land(x, y);
const isLand = (x, y) => x >= 0 && y >= 0 && x < W && y < H && L[y * W + x] > 0;
const nearSite = (x, y, r) => Object.values(P).some(([sx, sy]) => Math.hypot(x - sx, y - sy) < r);

function paintBase() {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = L[y * W + x];
    if (v <= 0) {
      const n = (hash(x, y, 5) - 0.5) * 0.03;
      if (v > -0.05 + n) img[y * W + x] = C.shallow2;
      else if (v > -0.11 + n) img[y * W + x] = C.shallow;
      else if (v > -0.2) img[y * W + x] = C.sea;
      else img[y * W + x] = C.deep;
      continue;
    }
    const r = ridge(x, y), f = noise(x, y, 7, 4);
    let c = v < 0.045 ? C.sand : C.grass;
    if (c === C.grass) c = f > 0.62 ? C.grassL : f < 0.3 ? C.grassD : C.grass;
    if (r > 0.25) c = C.forest;
    if (r > 0.55) c = (x + y) % 2 ? C.rock : C.rockL;
    if (r > 0.82) c = C.peak;
    img[y * W + x] = c;
  }
}

function paintReefAndWaves() {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = L[y * W + x];
    // Broken reef ring offshore, open in the north-west harbour and the river mouth.
    if (v < -0.13 && v > -0.15 && noise(x, y, 6, 11) > 0.45 && Math.hypot(x - 64, y - 36) > 24 && Math.hypot(x - 176, y - 176) > 18) set(x, y, C.reef);
    if (v <= 0 && v > -0.012) set(x, y, C.foam);
    if (v < -0.2 && hash(x, y, 7) > 0.988) { set(x, y, C.foam); set(x + 1, y, C.foam); set(x - 1, y + 1, C.shallow); }
  }
}

function blob(cx, cy, rx, ry, fn) {
  for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (d <= 1 + (noise(x, y, 5, 13) - 0.5) * 0.6 && isLand(x, y)) fn(x, y);
  }
}

function paintFields() {
  // Cane and vegetable plots around Cane Crossroads, tea terraces under Tea Heights.
  const [cx, cy] = P["cane-crossroads"];
  for (const [ox, oy, w, h, a, b] of [[-26, -14, 18, 9, C.cane, C.grassD], [6, -16, 16, 8, C.field, C.fieldD], [-30, 2, 14, 8, C.field, C.fieldD], [12, 0, 16, 9, C.cane, C.grassD], [-8, -26, 14, 7, C.cane, C.grassD]]) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = cx + ox + x, Y = cy + oy + y;
      if (isLand(X, Y) && L[Y * W + X] > 0.05) set(X, Y, y === h - 1 || x === w - 1 ? C.grassD : y % 2 ? b : a);
    }
  }
  const [tx, ty] = P["tea-heights"];
  for (let y = -18; y < 14; y++) for (let x = -24; x < 22; x++) {
    const X = tx + x, Y = ty + y;
    if (Math.hypot(x / 24, y / 16) < 1 && !nearSite(X, Y, 7) && ridge(X, Y) < 0.55) set(X, Y, (Y + Math.floor(X / 6)) % 3 === 0 ? C.teaD : C.tea);
  }
}

function tree(x, y, dark) {
  const top = dark ? C.forestD : C.forest;
  set(x, y - 2, top); set(x - 1, y - 1, top); set(x, y - 1, C.forestL); set(x + 1, y - 1, top);
  set(x - 1, y, top); set(x, y, top); set(x + 1, y, C.forestD); set(x, y + 1, C.trunk);
}
function palm(x, y) {
  set(x - 1, y - 2, C.forestL); set(x + 1, y - 2, C.forestL); set(x, y - 2, C.forest);
  set(x - 2, y - 1, C.forest); set(x + 2, y - 1, C.forest); set(x, y - 1, C.trunk); set(x, y, C.trunk);
}

function paintForests() {
  const groves = [
    [P["ebony-ridge"][0] + 4, P["ebony-ridge"][1] - 2, 34, 22], [210, 130, 22, 16], [120, 118, 16, 10],
    [64, 104, 14, 10], [176, 40, 20, 12], [232, 74, 14, 16], [96, 30, 12, 8],
  ];
  for (let y = 2; y < H - 1; y += 3) for (let x = 2; x < W - 2; x += 3) {
    const jx = x + Math.floor(hash(x, y, 21) * 2), jy = y + Math.floor(hash(x, y, 22) * 2);
    if (!isLand(jx, jy) || L[jy * W + jx] < 0.07 || nearSite(jx, jy, 9)) continue;
    const g = get(jx, jy);
    if (g === C.cane || g === C.field || g === C.fieldD || g === C.tea || g === C.teaD || g === C.peak) continue;
    const inGrove = groves.some(([gx, gy, rx, ry]) => ((jx - gx) / rx) ** 2 + ((jy - gy) / ry) ** 2 < 0.9 + (noise(jx, jy, 6, 23) - 0.5));
    const onRidge = ridge(jx, jy) > 0.25 && ridge(jx, jy) < 0.6;
    if (inGrove || onRidge || hash(jx, jy, 24) > 0.94) tree(jx, jy, hash(jx, jy, 25) > 0.5);
  }
  // Palms along the sandy south-west shore.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = L[y * W + x];
    if (v > 0.045 && v < 0.06 && x < 150 && y > 90 && hash(x, y, 26) > 0.86 && !nearSite(x, y, 6)) palm(x, y);
  }
}

function line(points, width, fn) {
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1];
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let s = 0; s <= n; s++) {
      const x = Math.round(ax + ((bx - ax) * s) / n), y = Math.round(ay + ((by - ay) * s) / n);
      for (let k = 0; k < width; k++) fn(x + (Math.abs(by - ay) > Math.abs(bx - ax) ? k : 0), y + (Math.abs(by - ay) > Math.abs(bx - ax) ? 0 : k));
    }
  }
}

function paintRiver() {
  // Crater lake -> waterfall cliff -> Mangrove Creek -> sea.
  const lake = [186, 72];
  blob(lake[0], lake[1], 6, 4, (x, y) => set(x, y, (x + y) % 5 ? C.river : C.riverL));
  const course = [[186, 76], [184, 88], [181, 96], [178, 106], [180, 116], [176, 126], [174, 136], [175, 146], [178, 156], [177, 166], [176, 180]];
  line(course, 2, (x, y) => set(x, y, C.river));
  line(course, 1, (x, y) => { if (hash(x, y, 31) > 0.6) set(x, y, C.riverL); });
  // Waterfall over the cliff face with spray pool.
  for (let y = 88; y < 98; y++) { set(183, y, C.foam); set(182, y, y % 2 ? C.riverL : C.foam); set(184, y, C.rockD); set(181, y, C.rockD); }
  for (const [dx, dy] of [[-2, 0], [2, 0], [-1, 1], [1, 1], [0, 1], [-3, 1], [3, 1]]) set(182 + dx, 98 + dy, C.foam);
  // Mangroves along the lower creek.
  const [mx, my] = P["mangrove-creek"];
  blob(mx + 10, my + 18, 12, 10, (x, y) => {
    const g = get(x, y);
    if (g !== C.river && g !== C.riverL && !nearSite(x, y, 6) && hash(x, y, 32) > 0.4) set(x, y, (x * 3 + y) % 7 ? C.mangrove : C.mud);
  });
}

function paintTrails() {
  const route = [
    P["coconut-cove"], [90, 150], P["cane-crossroads"], [140, 154], [160, 150], [171, 146], P["mangrove-creek"],
    [186, 132], [192, 118], P["ebony-ridge"], [176, 90], [164, 80], P["tea-heights"], [134, 82], [122, 88], P["market-junction"],
    [100, 80], [92, 68], P["harbour-city"],
  ];
  const branch = [[P["market-junction"], [110, 120], P["cane-crossroads"]], [P["coconut-cove"], [72, 110], [100, 96], P["market-junction"]]];
  for (const pts of [route, ...branch]) line(pts, 2, (x, y) => set(x, y + 1, C.pathD));
  for (const pts of [route, ...branch]) line(pts, 2, (x, y) => set(x, y, C.path));
  // Plank bridges where trails cross the river.
  for (let y = 0; y < H; y++) for (let x = 170; x < 190; x++) {
    if (get(x, y) === C.path && [get(x - 2, y), get(x + 2, y), get(x, y - 2), get(x, y + 2)].some((c) => c === C.river || c === C.riverL)) set(x, y, C.dock);
  }
}

function house(x, y, big) {
  const w = big ? 5 : 4;
  for (let i = -1; i < w + 1; i++) set(x + i, y - 1, i < 0 || i >= w ? C.roofD : C.roof);
  for (let i = 0; i < w; i++) set(x + i, y - 2, C.roof);
  for (let i = 0; i < w; i++) { set(x + i, y, C.wall); set(x + i, y + 1, i === 1 ? C.navy : C.wall); }
  set(x + w - 1, y, C.wallD); set(x + w - 1, y + 1, C.wallD);
  for (let i = -1; i <= w; i++) set(x + i, y + 2, C.grassD);
}
function tower(x, y, h) {
  for (let j = 0; j < h; j++) for (let i = 0; i < 4; i++) set(x + i, y - j, i === 3 ? C.towerD : j % 2 && (i === 1 || i === 2) ? C.glass : C.tower);
  for (let i = 0; i < 4; i++) set(x + i, y - h, i < 2 ? C.roof : C.roofD);
  for (let i = -1; i < 5; i++) set(x + i, y + 1, C.navy);
}
function clearPad([cx, cy], rx, ry, c) {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) set(cx + x, cy + y, c);
}

function paintSettlements() {
  const ground = { coast: C.sand, farm: C.grassL, river: C.grassL, forest: C.grass, hills: C.grassL, town: C.sandD, city: C.sandD };
  for (const s of SITES) clearPad(P[s.id], s.kind === "city" ? 13 : 8, s.kind === "city" ? 9 : 6, ground[s.kind]);
  const layouts = {
    "coconut-cove": [[-7, -2], [0, 2], [3, -3]],
    "cane-crossroads": [[-6, -2], [2, -3], [-1, 3]],
    "mangrove-creek": [[-7, -1], [-2, 3], [3, -2]],
    "ebony-ridge": [[-6, 0], [1, -3], [2, 2]],
    "tea-heights": [[-6, -1], [1, -3], [0, 2]],
    "market-junction": [[-8, -3], [-2, -3], [4, -3], [-6, 3], [1, 3]],
  };
  for (const [id, hs] of Object.entries(layouts)) {
    const [cx, cy] = P[id];
    hs.forEach(([dx, dy], i) => house(cx + dx, cy + dy, id === "market-junction" && i === 1));
  }
  // Market square stalls.
  const [mx, my] = P["market-junction"];
  for (let i = -4; i <= 4; i += 2) { set(mx + i, my, i % 4 ? C.roof : C.wall); set(mx + i, my + 1, C.dock); }
  // Harbour City: tall blocks, red roof terraces and a pier into the harbour.
  const [hx, hy] = P["harbour-city"];
  [[-11, 3, 9], [-6, 4, 12], [-1, 2, 14], [4, 4, 10], [9, 3, 8]].forEach(([dx, dy, h]) => tower(hx + dx, hy + dy, h));
  [[-10, 7], [-3, 8], [4, 8]].forEach(([dx, dy]) => house(hx + dx, hy + dy, false));
  // Pier towards the open north-west water with a boat.
  for (let i = 0; i < 9; i++) { set(hx - 8 - i, hy - 8 - i, C.dock); set(hx - 7 - i, hy - 8 - i, C.dock); set(hx - 7 - i, hy - 7 - i, C.pathD); }
  for (const [dx, dy, c] of [[0, 0, C.wall], [1, 0, C.wall], [2, 0, C.wall], [-1, 1, C.roofD], [0, 1, C.roof], [1, 1, C.roof], [2, 1, C.roof], [3, 1, C.roofD], [1, -1, C.wall], [1, -2, C.navy]])
    set(hx - 26 + dx, hy - 20 + dy, c);
}

function outlineLand() {
  // Darker wet-sand rim on the water side of the shore for crisp silhouettes.
  const copy = img.slice();
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (isLand(x, y) && !isLand(x, y + 1) && copy[y * W + x] === C.sand) set(x, y, C.sandD);
  }
}

paintBase();
paintReefAndWaves();
paintFields();
paintRiver();
paintForests();
outlineLand();
paintTrails();
paintSettlements();

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) { c = (crc ^ b) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encode(scale) {
  const w = W * scale, h = H * scale, raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) rgb(img[Math.floor(y / scale) * W + Math.floor(x / scale)]).forEach((v, i) => (raw[y * (w * 3 + 1) + 1 + x * 3 + i] = v));
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const out = process.argv[2] ?? new URL("../../public/hud/island.png", import.meta.url).pathname;
writeFileSync(out, encode(1));
if (process.argv[3]) writeFileSync(process.argv[3], encode(4));
