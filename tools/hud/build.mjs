// Builds the HUD icon sprites from hand-authored 16x16 grids.
// Usage: node tools/hud/build.mjs [previewPath]
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const PALETTE = {
  ".": null,
  K: "1b2340", // navy outline
  T: "0f5a5e", // deep teal shadow
  t: "1f8a84",
  Q: "3cc9c0", // turquoise
  q: "9af0e0",
  S: "8fd8f0", // sky
  G: "f2b233", // gold
  g: "c77a1f",
  Y: "ffe07a",
  C: "f0644f", // coral
  c: "b03a3a",
  p: "ff9a7a",
  W: "fff6dc", // ivory
  w: "e3cfa4",
  B: "9a5530", // leather
  b: "5c2e1e",
  L: "5cc24a", // leaf
  l: "2f8a3e",
  M: "a6e06a",
  R: "a9b4c4",
};

const ICONS = {
  map: [
    "................",
    "................",
    ".KKKKKKKKKKKKKK.",
    ".KWWWWwWWWwWWWK.",
    ".KWqQQtQQQtQQWK.",
    ".KWQQLlLLQtQQWK.",
    ".KWQLMlLLLtQQWK.",
    ".KWQLLlLlLlLQWK.",
    ".KWQGGlGLLtQQWK.",
    ".KWQQGwGGQtCQWK.",
    ".KWqQQtQQQtQQWK.",
    ".KWWWWwWWWwWWWK.",
    ".KKKKKKKKKKKKKK.",
    "..TTTTTTTTTTTT..",
    "................",
    "................",
  ],
  journal: [
    "................",
    "...KKKKKKKKKK...",
    "..KBpBBBBBBBKK..",
    "..KbBBBBBBBBKWK.",
    "..KbBGGGGGGBKWK.",
    "..KbBGYYYYGBKwK.",
    "..KbBGYlLYGBKWK.",
    "..KbBGYYlYGBKwK.",
    "..KbBGGGGGGBKWK.",
    "..KbBBBBBBBBKwK.",
    "..KbBBBBBBBBKWK.",
    "..KbBBBBBCcBKwK.",
    "..KbbbbbbCcbKKK.",
    "...KKKKKKCcKK...",
    "........KCcK....",
    ".........KK.....",
  ],
  bag: [
    ".....KKKKKK.....",
    "....KbKKKKbK....",
    "...KbK....KbK...",
    "..KKKKKKKKKKKK..",
    ".KpBBBBBBBBBBBK.",
    ".KBBBBBBBBBBBbK.",
    ".KBBBBBGGBBBBbK.",
    ".KbBBBGYYGBBbbK.",
    ".KKKKKGggGKKKKK.",
    ".KBBBBKGgKBBBbK.",
    ".KBBBBBKKBBBBbK.",
    ".KBBBBBBBBBBBbK.",
    ".KbBBBBBBBBBbbK.",
    ".KbbbbbbbbbbbbK.",
    "..KKKKKKKKKKKK..",
    "...TTTTTTTTTT...",
  ],
  pin: [
    "................",
    "......KKKK......",
    "....KKpCCCKK....",
    "...KpCCCCCCcK...",
    "...KCCCWWCCcK...",
    "..KpCCWWWWCCcK..",
    "..KCCCWWWwCCcK..",
    "..KCCCCwwCCCcK..",
    "...KCCCCCCCcK...",
    "...KcCCCCCccK...",
    "....KcCCCccK....",
    ".....KcCccK.....",
    "......KccK......",
    ".......KK.......",
    ".....TTTTTT.....",
    "................",
  ],
  coin: [
    "................",
    ".....KKKKKK.....",
    "...KKYYYYGGKK...",
    "..KYYGGGGGGggK..",
    "..KYGGYYYYgGgK..",
    ".KYGGYGGGGgGGgK.",
    ".KYGYGGGGGGgGgK.",
    ".KYGYGGWGGGgGgK.",
    ".KYGYGGGGGGgGgK.",
    ".KYGGgGGGGgGGgK.",
    "..KGGGgggggGgK..",
    "..KgGGGGGGGggK..",
    "...KKggggggKK...",
    ".....KKKKKK.....",
    "....TTTTTTTT....",
    "................",
  ],
  star: [
    "................",
    ".......KK.......",
    "......KYGK......",
    "......KYGK......",
    ".....KYYGgK.....",
    ".KKKKKYYGgKKKKK.",
    ".KYYYYYWGGGGGgK.",
    "..KYGGGWGGGGgK..",
    "...KGGGGGGGgK...",
    "....KGGGGGGgK...",
    "...KGGGgKGGGgK..",
    "...KGGgKKKGGgK..",
    "..KGgKK...KKggK.",
    "..KKK.......KKK.",
    "................",
    "................",
  ],
  sun: [
    "................",
    ".......KK.......",
    "..KK..KCCK..KK..",
    "..KCK.KKKK.KCK..",
    "...KKKYYGGKKK...",
    "....KYYYYGGgK...",
    ".KKKYYWYGGGgKKK.",
    "KCCKYYYGGGGgKCCK",
    ".KKKYGGGGGGgKKK.",
    "....KGGGGGggK...",
    "...KKKgggggKKK..",
    "..KCK.KKKK.KCK..",
    "..KK..KCCK..KK..",
    ".......KK.......",
    "................",
    "................",
  ],
  rain: [
    "................",
    "................",
    ".....KKKK.......",
    "....KWWWWK.KK...",
    "..KKWWWWWWKWWK..",
    ".KWWWWWWWWWWWwK.",
    ".KWWWWWWWWWWwwK.",
    ".KwWWWWWWWWwwRK.",
    "..KRRRRRRRRRRK..",
    "...KKKKKKKKKK...",
    "...KQ..KQ..KQ...",
    "..KqQK.qQK.qQK..",
    "..KQQKKQQKKQQK..",
    "...KK..KK..KK...",
    "................",
    "................",
  ],
  talk: [
    "................",
    "................",
    "..KKKKKKKKKKKK..",
    ".KWWWWWWWWWWWwK.",
    "KWWWWWWWWWWWWWwK",
    "KWWQQWWQQWWQQWwK",
    "KWWtQWWtQWWtQwwK",
    "KwWWWWWWWWWWWwwK",
    ".KwwwwwwwwwwwwK.",
    "..KKKwwKKKKKKK..",
    "....KwK.........",
    "....KK..........",
    "................",
    "................",
    "................",
    "................",
  ],
  bike: [
    "................",
    "................",
    "..........KKK...",
    "...KKKK...KCKK..",
    "....KCK...KCK...",
    "....KCCCCCCCK...",
    "...KCKCKKKKCK...",
    "..KKCKKCK.KKCK..",
    ".KKCKKKKCKKKKCK.",
    "KTKKKCK.KCKKTKCK",
    "KT.KCGCCCKKT.KCK",
    "KT..KKKKKKKT..TK",
    "KT....TKKT....TK",
    ".KT..TK..KT..TK.",
    "..KTTK....KTTK..",
    "...KK......KK...",
  ],
  sound: [
    "................",
    "................",
    "......KK...KK...",
    ".....KWK...KQK..",
    "....KWWK.KK.KQK.",
    ".KKKWWWK.KQK.KQK",
    ".KWWWWWK..KQKKQK",
    ".KWWWWWK..KQKKQK",
    ".KwwwwwK..KtKKtK",
    ".KKKwwwK.KtK.KtK",
    "....KwwK.KK.KtK.",
    ".....KwK...KtK..",
    "......KK...KK...",
    "................",
    "................",
    "................",
  ],
  leaf: [
    "................",
    "...........KKK..",
    ".........KKMLK..",
    ".......KKMLLLK..",
    "......KMLLLlLK..",
    ".....KMLLLlLLK..",
    "....KMLLLlLLlK..",
    "....KLLLlLLLlK..",
    "...KMLLlLLLlK...",
    "...KLLlLLLllK...",
    "...KLlLLLllK....",
    "...KlLLlllK.....",
    "..KlKKKKKK......",
    ".KlK............",
    ".KK.............",
    "................",
  ],
  emblem: [
    ".....KKKKKK.....",
    "...KKSSSSSSKK...",
    "..KSSSSSSYYSSK..",
    ".KSSSSSSSYYSSSK.",
    ".KSSSLLLSSSSSSK.",
    "KSSSLLlLLSSSSSSK",
    "KSSSSSBlSSSSSSSK",
    "KSSSSSBSSSSSSSSK",
    "KSSSSSBSSSSSSSSK",
    "KSSSYYBYYYSSSSSK",
    "KQQGGGGGGGGQQQQK",
    ".KQQgggggQQqQQK.",
    ".KQqQQQQQQQQQQK.",
    "..KQQQQqQQQQQK..",
    "...KKTTTTTTKK...",
    ".....KKKKKK.....",
  ],
};

const SIZE = 16;

function crc32(buf) {
  let c = ~0;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function rasterize(name, rows) {
  if (rows.length !== SIZE) throw new Error(`${name}: expected ${SIZE} rows`);
  const px = Buffer.alloc(SIZE * SIZE * 4);
  rows.forEach((row, y) => {
    if (row.length !== SIZE) throw new Error(`${name} row ${y}: length ${row.length}`);
    [...row].forEach((ch, x) => {
      if (!(ch in PALETTE)) throw new Error(`${name} row ${y}: unknown '${ch}'`);
      const hex = PALETTE[ch];
      if (!hex) return;
      px.set([...Buffer.from(hex, "hex"), 255], (y * SIZE + x) * 4);
    });
  });
  return px;
}

function preview(sprites, scale) {
  const cell = SIZE * scale + 8;
  const w = cell * sprites.length;
  const h = cell;
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) out.set([0x4f, 0x9a, 0x5a, 255], i * 4);
  sprites.forEach((px, i) => {
    for (let y = 0; y < SIZE * scale; y++) {
      for (let x = 0; x < SIZE * scale; x++) {
        const s = (Math.floor(y / scale) * SIZE + Math.floor(x / scale)) * 4;
        if (px[s + 3] === 0) continue;
        out.set(px.subarray(s, s + 4), ((y + 4) * w + i * cell + 4 + x) * 4);
      }
    }
  });
  return encodePng(w, h, out);
}

const outDir = new URL("../../public/hud/", import.meta.url);
mkdirSync(outDir, { recursive: true });
const sprites = Object.entries(ICONS).map(([name, rows]) => {
  const px = rasterize(name, rows);
  writeFileSync(new URL(`${name}.png`, outDir), encodePng(SIZE, SIZE, px));
  return px;
});
if (process.argv[2]) writeFileSync(process.argv[2], preview(sprites, 4));
console.log(`wrote ${sprites.length} icons`);
