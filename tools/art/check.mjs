// Validates manifest: every referenced frame lies inside its sheet and sheets exist.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/manifest.json'), 'utf8'));
const errors = [];
const inside = (sheet, x, y, w, h, label) => {
  if (x < 0 || y < 0 || x + w > sheet.width || y + h > sheet.height || x % 16 || y % 8) errors.push(`${label} out of sheet/grid`);
};
for (const b of m.biomes) for (const s of m.seasons) for (const k of ['terrain', 'objects']) {
  const f = path.join(ROOT, 'public', m.sheets[k].path.replace('{biome}', b).replace('{season}', s));
  if (!fs.existsSync(f)) errors.push(`missing ${f}`);
}
for (const [n, t] of Object.entries(m.tiles)) for (const [x, y] of t.frames) inside(m.sheets.terrain, x, y, 16, 16, n);
for (const [n, o] of Object.entries(m.objects)) for (const [x, y] of o.frames) inside(m.sheets.objects, x, y, o.w, o.h, n);
for (const [set, a] of Object.entries(m.autotiles)) for (const t of Object.values(a.pieces)) if (!m.tiles[t]) errors.push(`${set} -> ${t}`);
const c = m.characters;
if (c.npcs.length !== 112) errors.push('need exactly 112 NPC rows');
if (c.rows.player !== 0) errors.push('player must occupy row 0');
c.npcs.forEach(({ index, row }, i) => {
  if (index !== i || row !== i + 1) errors.push(`NPC ${i}: expected index ${i}, row ${i + 1}`);
});
if ((c.npcs.length + 1) * c.frameH !== m.sheets.characters.height) errors.push('character rows mismatch');
const sheet = m.sheets.characters;
const png = fs.readFileSync(path.join(ROOT, 'public', sheet.path));
// PNG IHDR stores width and height as big-endian integers.
if (png.readUInt32BE(16) !== sheet.width || png.readUInt32BE(20) !== sheet.height) errors.push('character PNG dimensions differ from manifest');
const counts = { tiles: Object.keys(m.tiles).length, objects: Object.keys(m.objects).length, items: Object.keys(m.items).length, npcs: c.npcs.length };
if (counts.tiles + counts.objects + counts.items < 60) errors.push('fewer than 60 sprites');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('manifest ok', JSON.stringify(counts));
