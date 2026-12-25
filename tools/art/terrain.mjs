import { Img, hash, mix } from './pixel.mjs';

const T = 16;
const pick = (ramp, v) => ramp[v > 0.9 ? 3 : v > 0.55 ? 2 : v > 0.12 ? 1 : 0];

function grass(p, seed = 1) {
  const g = p.grass, t = new Img(T, T);
  t.fill(() => g[2]);
  // Sparse hand-placed tufts (ref: flat bright grass with small blade marks).
  const spots = [[3, 4], [11, 2], [7, 10], [13, 12], [1, 13]];
  spots.forEach(([x, y], i) => {
    if (hash(i, seed, 1) < 0.35) return;
    t.set(x, y, g[1]); t.set(x + 2, y, g[1]); t.set(x + 1, y + 1, g[1]); t.set(x + 1, y, g[3]);
  });
  if (seed === 5) for (const [x, y] of [[5, 6], [6, 6], [5, 7], [12, 9], [13, 9]]) t.set(x, y, g[3]);
  return t;
}

function grassFlowers(p, seed, colors) {
  const t = grass(p, seed);
  for (let i = 0; i < 3; i++) {
    const x = 3 + Math.floor(hash(i, 1, seed) * 10), y = 3 + Math.floor(hash(i, 2, seed) * 10), c = colors[i % colors.length];
    for (const [ox, oy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) t.set(x + ox, y + oy, c);
    t.set(x, y, '#ffe46a');
    t.set(x, y + 2, p.grass[0]);
  }
  return t;
}

const TUFT = [
  '...d....d...',
  '..dLd..dLd..',
  '.dLlLd.dlLd.',
  '.dlLLddLLld.',
  'dLlLlLdlLlLd',
  'dlLLllLLlLLd',
  'ddlLddLlLdd.',
];
function tallGrass(p, frame = 0) {
  const r = p.tall, t = new Img(T, T);
  t.fill((x, y) => (hash(x, y, 9) > 0.7 ? r[2] : r[1]));
  const map = { d: r[0], l: r[2], L: r[3] };
  for (const [ox, oy] of [[-2, 0], [6, 0], [2, 8], [10, 8], [-6, 8]]) {
    t.template(TUFT.map((row) => row.padStart(12, '.')), map, ox + frame, oy);
  }
  for (let x = 0; x < T; x += 3) t.set(x + 1, 1 + (x % 2) * 8, r[3]);
  return t;
}

function speckled(ramp, seed, pebbles) {
  const t = new Img(T, T);
  t.fill(() => ramp[2]);
  for (let i = 0; i < pebbles; i++) {
    const x = Math.floor(hash(i, 1, seed) * 14) + 1, y = Math.floor(hash(i, 2, seed) * 14) + 1;
    t.set(x, y, ramp[1]); t.set(x + 1, y, ramp[1]); t.set(x, y - 1, ramp[3]);
  }
  return t;
}
function sand(p, seed = 2) {
  const s = p.sand, t = speckled(s, seed, 2);
  if (seed === 3) { t.set(5, 9, '#f6b6c8'); t.set(6, 9, '#e07a9a'); t.set(5, 8, '#ffffff'); t.set(11, 4, '#ffffff'); t.set(12, 4, '#c8c8d8'); }
  return t;
}

function dirt(p, seed = 4) {
  return speckled(p.dirt, seed, seed === 8 ? 5 : 2);
}

/** Tileable animated water: flat colour with sparse drifting ripple dashes. */
function water(ramp, frame, seed) {
  const t = new Img(T, T);
  t.fill(() => ramp[1]);
  const marks = [[2, 3], [9, 6], [5, 11], [12, 13]];
  marks.forEach(([mx, my], i) => {
    const x = (mx + frame + i) % 16, y = (my + seed) % 16;
    for (let k = 0; k < 4; k++) t.set((x + k) % 16, y, ramp[2]);
    t.set((x + 1) % 16, (y + 1) % 16, ramp[0]); t.set((x + 2) % 16, (y + 1) % 16, ramp[0]);
  });
  if (frame % 2 === 0) t.set((7 + seed * 3) % 16, (2 + frame * 3) % 16, ramp[3]);
  return t;
}

function reef(p, frame) {
  const t = water(p.lagoon, frame, 11);
  const blobs = [[4, 4, 0], [11, 6, 1], [6, 11, 2], [12, 12, 3]];
  for (const [cx, cy, k] of blobs) {
    const c = p.reef[k];
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++)
      if (x * x + y * y <= 4 && hash(cx + x, cy + y, 5) > 0.25) t.set(cx + x, cy + y, (x + y) < 0 ? mix(c, '#ffffff', 0.3) : c);
    t.set(cx, cy, mix(c, '#000000', 0.35));
  }
  return t;
}

const AUTOTILE_PIECES = ['c', 'n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se', 'inw', 'ine', 'isw', 'ise'];
const wob = (t) => 4 + [0, 1, 1, 0, 0, 0, 1, 2, 1, 0, 0, 1, 0, 0, 0, 0][((t % 16) + 16) % 16];

/** Is pixel (x,y) inside region X for a piece; outside means neighbouring terrain Y. */
function insideFor(piece) {
  const N = (x, y) => y >= wob(x), S = (x, y) => y <= 15 - wob(x), W = (x, y) => x >= wob(y), E = (x, y) => x <= 15 - wob(y);
  const corner = (fx, fy) => (x, y) => {
    const X = fx ? 15 - x : x, Y = fy ? 15 - y : y;
    return X >= 4 && Y >= 4 && X + Y >= 10;
  };
  const inner = (fx, fy) => (x, y) => {
    const X = fx ? 15 - x : x, Y = fy ? 15 - y : y;
    return !(X < 4 && Y < 4 && X + Y < 6);
  };
  return {
    c: () => true, n: N, s: S, w: W, e: E,
    nw: corner(0, 0), ne: corner(1, 0), sw: corner(0, 1), se: corner(1, 1),
    inw: inner(0, 0), ine: inner(1, 0), isw: inner(0, 1), ise: inner(1, 1),
  }[piece];
}

function compose(inner, outer, piece, rim) {
  const fn = insideFor(piece), t = new Img(T, T);
  const edge = (x, y, want) => [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => fn(x + a, y + b) === want);
  t.fill((x, y) => {
    const ins = fn(x, y);
    if (ins && rim.inner && edge(x, y, false)) return rim.inner(x, y);
    if (!ins && rim.outer && edge(x, y, true)) return rim.outer(x, y);
    if (ins && rim.inner2 && [[0, 2], [0, -2], [2, 0], [-2, 0]].some(([a, b]) => !fn(x + a, y + b))) return rim.inner2(x, y) ?? inner.get(x, y);
    return ins ? inner.get(x, y) : outer.get(x, y);
  });
  return t;
}

/** Collect every terrain tile; each entry may hold animation frames. */
export function terrain(p) {
  const out = [];
  const add = (name, frames, meta) => out.push({ name, frames: Array.isArray(frames) ? frames : [frames], ...meta });
  const F = [0, 1, 2, 3];

  add('grass', grass(p, 1), { walkable: true, group: 'ground' });
  add('grass_alt', grass(p, 5), { walkable: true, group: 'ground' });
  add('grass_flowers_red', grassFlowers(p, 6, [p.flame[2], p.pink[2]]), { walkable: true, group: 'ground' });
  add('grass_flowers_white', grassFlowers(p, 7, ['#ffffff', p.wallYellow[3]]), { walkable: true, group: 'ground' });
  add('tall_grass', [tallGrass(p, 0), tallGrass(p, 1)], { walkable: true, group: 'ground', fps: 2, note: 'encounter/forage grass' });
  add('sand', sand(p, 2), { walkable: true, group: 'ground' });
  add('sand_shells', sand(p, 3), { walkable: true, group: 'ground' });
  add('dirt', dirt(p, 4), { walkable: true, group: 'ground' });
  add('dirt_pebbles', dirt(p, 8), { walkable: true, group: 'ground' });
  add('lagoon', F.map((f) => water(p.lagoon, f, 3)), { walkable: false, group: 'water', fps: 3 });
  add('ocean', F.map((f) => water(p.ocean, f, 4)), { walkable: false, group: 'water', fps: 3 });
  add('reef', F.map((f) => reef(p, f)), { walkable: false, group: 'water', fps: 3 });
  add('sugar_cane', [cane(p, 0), cane(p, 1)], { walkable: false, group: 'crop', fps: 2 });
  add('tea_rows', tea(p), { walkable: false, group: 'crop' });
  add('cobble', cobble(p), { walkable: true, group: 'road' });
  add('asphalt', asphalt(p, false), { walkable: true, group: 'road' });
  add('asphalt_line', asphalt(p, true), { walkable: true, group: 'road' });
  add('planks_h', planks(p, false), { walkable: true, group: 'deck', note: 'jetty/bridge east-west' });
  add('planks_v', planks(p, true), { walkable: true, group: 'deck', note: 'jetty/bridge north-south' });
  add('floor_wood', planks(p, false, 1), { walkable: true, group: 'interior' });
  add('floor_tile', floorTile(p), { walkable: true, group: 'interior' });
  add('mud', mud(p), { walkable: true, group: 'ground', note: 'mangrove margin' });
  add('basalt_wall', basaltWall(p), { walkable: false, group: 'wall', note: 'dry-stone basalt field wall' });

  const cliffT = cliffTiles(p);
  for (const [k, img] of Object.entries(cliffT)) add(k, img, { walkable: k === 'cliff_stairs', group: 'cliff' });

  const sets = [
    ['sand_on_grass', sand(p, 2), grass(p, 1), { outer: () => p.grass[0], inner: () => p.sand[0] }, true],
    ['dirt_on_grass', dirt(p, 4), grass(p, 1), { outer: () => p.grass[0], inner: () => p.dirt[0] }, true],
    ['tall_on_grass', tallGrass(p, 0), grass(p, 1), { inner: () => p.tall[0] }, true],
  ];
  for (const [set, inner, outer, rim, walk] of sets)
    for (const piece of AUTOTILE_PIECES) add(`${set}_${piece}`, compose(inner, outer, piece, rim), { walkable: walk, group: 'autotile', autotile: set, piece });

  // Water inside sand: foam ring animates with the water.
  const foamRim = (f) => ({
    inner: (x, y) => ((x * 3 + y + f * 2) % 7 === 0 ? p.lagoon[3] : p.foam),
    inner2: (x, y) => ((x + y + f) % 3 === 0 ? p.lagoon[3] : null),
    outer: () => mix(p.sand[0], p.lagoon[0], 0.35),
  });
  for (const [set, ramp] of [['lagoon_in_sand', p.lagoon], ['ocean_in_sand', p.ocean]])
    for (const piece of AUTOTILE_PIECES)
      add(`${set}_${piece}`, F.map((f) => compose(water(ramp, f, set === 'ocean_in_sand' ? 4 : 3), sand(p, 2), piece, foamRim(f))), {
        walkable: false, group: 'autotile', autotile: set, piece, fps: 3,
      });
  // Water against basalt rock shore.
  for (const piece of AUTOTILE_PIECES)
    add(`ocean_in_rock_${piece}`, F.map((f) => compose(water(p.ocean, f, 4), rockGround(p), piece, foamRim(f))), {
      walkable: false, group: 'autotile', autotile: 'ocean_in_rock', piece, fps: 3,
    });
  return out;
}

function cane(p, f) {
  const t = new Img(T, T), c = p.cane;
  t.fill((x, y) => (hash(x, y, 1) > 0.5 ? p.tall[0] : p.grass[0]));
  for (let sx = 1; sx < 16; sx += 4) {
    for (let y = 2; y < 16; y++) t.set(sx, y, y % 5 === 0 ? c[0] : c[1]), t.set(sx + 1, y, y % 5 === 0 ? c[1] : c[2]);
    const lean = f ? 1 : 0;
    t.line(sx + 1, 4, sx + 3 + lean, 1, c[3]);
    t.line(sx, 6, sx - 2 + lean, 3, c[2]);
    t.line(sx + 1, 10, sx + 3 + lean, 8, c[2]);
  }
  return t;
}

function tea(p) {
  const t = new Img(T, T);
  t.fill((x, y) => (y % 8 >= 6 ? p.dirt[hash(x, y, 2) > 0.5 ? 1 : 0] : pick(p.tea, 0.25 + hash(x, y, 7) * 0.5 + (y % 8 < 2 ? 0.3 : 0))));
  for (let x = 0; x < 16; x += 2) { t.set(x, 0, p.tea[3]); t.set(x + 1, 8, p.tea[3]); }
  return t;
}

function cobble(p) {
  const t = new Img(T, T), s = p.stone;
  t.fill(() => s[0]);
  const stones = [[3, 3, 3, 2.5], [10, 2, 3.5, 2.5], [6, 8, 3.5, 2.5], [13, 8, 2.5, 2.5], [0, 8, 2, 2.5], [16, 8, 2, 2.5], [3, 13, 3, 2.5], [10, 13, 3.5, 2.5], [10, -3, 3.5, 2.5], [3, 19, 3, 2.5], [10, 19, 3.5, 2.5], [3, -3, 3, 2.5]];
  for (const [cx, cy, rx, ry] of stones) t.ball(cx, cy, rx, ry, [s[1], s[1], s[2], s[3]]);
  return t;
}

function asphalt(p, line) {
  const t = new Img(T, T);
  t.fill((x, y) => mix(p.metal[1], p.metal[hash(x, y, 9) > 0.7 ? 2 : 0], 0.35));
  if (line) for (let x = 2; x < 12; x++) t.set(x, 7, '#f2e6a0'), t.set(x, 8, '#d8c878');
  return t;
}

function planks(p, vertical, seed = 0) {
  const t = new Img(T, T), w = p.wood;
  t.fill((X, Y) => {
    const x = vertical ? Y : X, y = vertical ? X : Y;
    const k = y % 4;
    if (k === 3) return w[0];
    if ((x + Math.floor(y / 4) * 7 + seed * 3) % 16 === 0) return w[0];
    if (k === 0) return w[3];
    return hash(x >> 1, y, 4 + seed) > 0.7 ? w[1] : w[2];
  });
  if (!seed) for (const y of [1, 5, 9, 13]) t.set(vertical ? y : 2, vertical ? 2 : y, p.metal[2]);
  return t;
}

function floorTile(p) {
  const t = new Img(T, T);
  t.fill((x, y) => {
    if (x % 8 === 7 || y % 8 === 7) return p.stone[1];
    const chk = ((x >> 3) + (y >> 3)) % 2;
    return chk ? p.white[2] : p.roofRed[2];
  });
  return t;
}

function mud(p) {
  const t = new Img(T, T);
  t.fill((x, y) => {
    const v = hash(x, y, 13);
    const wet = Math.sin((x + y * 2) / 3) > 0.6;
    return wet ? mix(p.lagoon[0], p.dirt[0], 0.5) : v > 0.6 ? p.dirt[1] : mix(p.dirt[0], p.grass[0], 0.4);
  });
  return t;
}

function rockGround(p) {
  const t = new Img(T, T), b = p.basalt;
  t.fill((x, y) => pick(b, 0.25 + hash(x >> 1, y >> 1, 3) * 0.55));
  return t;
}

function basaltWall(p) {
  const t = new Img(T, T), b = p.basalt;
  t.fill((x, y) => (y > 13 ? mix(p.grass[0], b[0], 0.5) : b[0]));
  const stones = [[3, 3, 3], [10, 2, 3], [6, 8, 3], [13, 9, 2], [1, 10, 2], [9, 12, 2]];
  for (const [cx, cy, r] of stones) t.ball(cx, cy, r + 0.5, r, b);
  return t;
}

function cliffFace(p, x, y, side) {
  const c = p.cliff;
  if (side === 'l' && x === 0) return c[0];
  if (side === 'r' && x === 15) return c[0];
  const strata = y % 6 === 0 ? 1 : 0;
  const crack = hash(x >> 2, Math.floor(y / 6), 21) > 0.6 && x % 4 === 1;
  if (crack) return c[0];
  if (x % 4 === 2 && hash(x >> 2, Math.floor(y / 6), 21) > 0.6) return c[3];
  return c[1 + strata + (hash(x, y, 4) > 0.8 ? 1 : 0)];
}

function cliffTiles(p) {
  const res = {};
  for (const side of ['l', 'm', 'r']) {
    const top = grass(p, 1), face = new Img(T, T), basePiece = new Img(T, T);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        if (y >= 11) top.set(x, y, y === 11 ? p.grass[0] : cliffFace(p, x, y, side));
        face.set(x, y, cliffFace(p, x, y, side));
        basePiece.set(x, y, y < 9 ? cliffFace(p, x, y, side) : y === 9 ? p.cliff[0] : mix(grass(p, 1).get(x, y), '#000000', y < 12 ? 0.35 : 0));
      }
    if (side !== 'm') {
      const sx = side === 'l' ? 0 : 15;
      for (let y = 0; y < 11; y++) top.set(sx, y, p.grass[0]);
    }
    res[`cliff_top_${side}`] = top;
    res[`cliff_face_${side}`] = face;
    res[`cliff_base_${side}`] = basePiece;
  }
  for (const side of ['w', 'e']) {
    const t = grass(p, 1);
    for (let y = 0; y < 16; y++) for (let k = 0; k < 4; k++) {
      const x = side === 'w' ? k : 15 - k;
      t.set(x, y, k === 3 ? p.grass[0] : cliffFace(p, x, y, 'm'));
    }
    res[`cliff_side_${side}`] = t;
  }
  const st = new Img(T, T);
  st.fill((x, y) => {
    if (x < 2 || x > 13) return p.cliff[0];
    const k = y % 4;
    return k === 0 ? p.stone[3] : k === 3 ? p.stone[0] : p.stone[k === 1 ? 2 : 1];
  });
  res.cliff_stairs = st;
  return res;
}
