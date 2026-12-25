// Generates runtime sheets and manifest. Usage: node tools/art/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePng } from './png.mjs';
import { Img } from './pixel.mjs';
import { palette, seasons, biomes } from './palettes.mjs';
import { terrain } from './terrain.mjs';
import { objects } from './objects.mjs';
import { people } from './characters.mjs';
import { items } from './items.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'public/assets');
const SEASONS = ['summer', 'transition', 'winter', 'cyclone'];
const BIOMES = ['coast', 'farm', 'river', 'forest', 'hills', 'market', 'harbour'];
for (const s of SEASONS) if (!seasons[s]) throw new Error(s);
for (const b of BIOMES) if (!biomes[b]) throw new Error(b);

function save(rel, img) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, encodePng(img.w, img.h, img.d));
}

/** Terrain: 16 cols of 16px; frames of one tile are consecutive cells. */
function packTerrain(list) {
  const cols = 16, cells = list.reduce((n, t) => n + t.frames.length, 0);
  const img = new Img(cols * 16, Math.ceil(cells / cols) * 16);
  const tiles = {};
  let i = 0;
  for (const t of list) {
    const frames = t.frames.map((f) => {
      const x = (i % cols) * 16, y = Math.floor(i / cols) * 16;
      img.blit(f, x, y);
      i++;
      return [x, y];
    });
    const { name, frames: _f, ...meta } = t;
    tiles[name] = { frames, ...meta };
  }
  return { img, tiles };
}

/** Shelf packer on a 16px grid; deterministic given input order. */
function packShelves(list, width) {
  const placed = [];
  let x = 0, y = 0, shelf = 0;
  for (const o of list)
    for (const f of o.frames) {
      if (x + f.w > width) { x = 0; y += shelf; shelf = 0; }
      placed.push([o, f, x, y]);
      x += f.w;
      shelf = Math.max(shelf, f.h);
    }
  const img = new Img(width, y + shelf);
  const out = {};
  for (const [o, f, px, py] of placed) {
    img.blit(f, px, py);
    const e = (out[o.name] ??= { frames: [], w: f.w, h: f.h, anchor: o.anchor, collision: o.collision, layer: o.layer, ...(o.fps ? { fps: o.fps } : {}) });
    e.frames.push([px, py]);
  }
  return { img, objects: out };
}

function buildCharacters() {
  const { player, npcs } = people();
  const rows = [player.frames, ...npcs.map((n) => n.frames)];
  const img = new Img(12 * 16, rows.length * 24);
  rows.forEach((frames, r) => frames.forEach((f, c) => img.blit(f, c * 16, r * 24)));
  save('sheets/characters.png', img);
  return {
    img,
    meta: {
      frameW: 16, frameH: 24, anchor: [8, 22], directions: ['down', 'up', 'left', 'right'], framesPerDirection: 3,
      walkCycle: [1, 0, 2, 0], walkFps: 8,
      rows: { player: 0 },
      npcs: npcs.map((n, i) => ({ index: i, row: i + 1, role: n.role })),
    },
  };
}

function buildItems() {
  const names = Object.keys(items), cols = 8;
  const img = new Img(cols * 16, Math.ceil(names.length / cols) * 16);
  const out = {};
  names.forEach((n, i) => {
    const x = (i % cols) * 16, y = Math.floor(i / cols) * 16;
    img.blit(items[n], x, y);
    out[n] = { x, y, w: 16, h: 16 };
  });
  save('sheets/items.png', img);
  return out;
}

const AUTOSETS = ['sand_on_grass', 'dirt_on_grass', 'tall_on_grass', 'lagoon_in_sand', 'ocean_in_sand', 'ocean_in_rock'];
const PIECES = ['c', 'n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se', 'inw', 'ine', 'isw', 'ise'];

function main() {
  let layout = null;
  for (const biome of BIOMES)
    for (const season of SEASONS) {
      const p = palette(season, biome);
      const t = packTerrain(terrain(p));
      const o = packShelves(objects(p), 256);
      save(`sheets/terrain/${biome}-${season}.png`, t.img);
      save(`sheets/objects/${biome}-${season}.png`, o.img);
      const sig = JSON.stringify([t.tiles, o.objects]);
      if (layout && layout.sig !== sig) throw new Error(`Layout drift in ${biome}-${season}`);
      layout ??= { sig, tiles: t.tiles, objects: o.objects, tw: t.img.w, th: t.img.h, ow: o.img.w, oh: o.img.h };
    }
  const chars = buildCharacters();
  const itemMeta = buildItems();
  const autotiles = Object.fromEntries(AUTOSETS.map((s) => [s, { pieces: Object.fromEntries(PIECES.map((k) => [k, `${s}_${k}`])) }]));
  const manifest = {
    version: 1,
    tileSize: 16,
    rendering: { integerScale: true, smoothing: false },
    seasons: SEASONS,
    biomes: BIOMES,
    sheets: {
      terrain: { path: '/assets/sheets/terrain/{biome}-{season}.png', width: layout.tw, height: layout.th },
      objects: { path: '/assets/sheets/objects/{biome}-{season}.png', width: layout.ow, height: layout.oh },
      characters: { path: '/assets/sheets/characters.png', width: chars.img.w, height: chars.img.h },
      items: { path: '/assets/sheets/items.png' },
    },
    tiles: layout.tiles,
    autotiles,
    objects: layout.objects,
    characters: chars.meta,
    items: itemMeta,
    art: { keyArt: '/assets/art/key-art.png', titleBackground: '/assets/art/title-bg.png' },
  };
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
  const counts = { tiles: Object.keys(manifest.tiles).length, objects: Object.keys(manifest.objects).length, npcs: chars.meta.npcs.length, items: Object.keys(itemMeta).length };
  console.log(JSON.stringify(counts));
}

main();
