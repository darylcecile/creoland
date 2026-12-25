// Checks public/heritage/island.png: fixed size, 12 non-empty cells, sprite inside each cell, flag stripe order.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const buf = readFileSync(new URL('../../public/heritage/island.png', import.meta.url));
const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
if (w !== 256 || h !== 192) throw new Error(`atlas is ${w}x${h}, expected 256x192`);
const idat = [];
for (let p = 8; p < buf.length;) {
  const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8);
  if (type === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + len));
  p += 12 + len;
}
const raw = inflateSync(Buffer.concat(idat)); // encoder writes filter 0 rows only
const px = (x, y) => raw.subarray(y * (w * 4 + 1) + 1 + x * 4, y * (w * 4 + 1) + 5 + x * 4);

const failures = [];
for (let id = 0; id < 12; id++) {
  const cx = (id % 4) * 64, cy = Math.floor(id / 4) * 64;
  let minX = 64, maxX = -1, minY = 64, maxY = -1;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (px(cx + x, cy + y)[3]) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  if (maxX < 0) failures.push(`cell ${id} is empty`);
  else if (maxY < 58) failures.push(`cell ${id} is not grounded (bottom ${maxY})`);
  console.log(`cell ${id}: ${maxX - minX + 1}x${maxY - minY + 1} at x${minX}-${maxX} y${minY}-${maxY}`);
}
// Flag (cell 3): sample down the fly at x=44 for the red, blue, yellow, green order.
const order = [];
for (let y = 20; y < 50; y++) {
  const [r, g, b, a] = px(192 + 44, y);
  if (!a) continue;
  const c = r > 180 && g > 140 ? 'yellow' : r > 150 ? 'red' : b > g && b > 60 ? 'blue' : g > 100 ? 'green' : null;
  if (c && order.at(-1) !== c) order.push(c);
}
if (order.join() !== 'red,blue,yellow,green') failures.push(`flag order ${order.join()}`);
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log('heritage atlas ok');
