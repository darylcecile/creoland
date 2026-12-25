// Builds the derived pixel art in assets/images/ from the game's own art. Every output is 1× and is scaled up in CSS.
// Run from promo/: `npm run images` (only needed after the game art changes).
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const OUT = 'assets/images'
const GAME = '..'

const ffmpeg = (args, input) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { input })
const crop = (source, filter, name) => ffmpeg(['-i', `${GAME}/public/${source}`, '-vf', `format=rgba,${filter}`, `${OUT}/${name}.png`])

// Paints one PNG from a function that returns a hex colour, or undefined for a clear pixel.
function paint(name, width, height, colourAt) {
  const pixels = Buffer.alloc(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const colour = colourAt(x, y)
      if (colour) pixels.set([...Buffer.from(colour.slice(1), 'hex'), 255], (y * width + x) * 4)
    }
  }
  ffmpeg(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-i', '-', `${OUT}/${name}.png`], pixels)
}

// The island chart as a 320×180 frame, so 6× fills 1920×1080. The open sea is mirrored to fill the sides.
crop('hud/island.png', 'crop=288:180:0:0,pad=320:180:24:0,fillborders=24:8:0:0:mirror', 'island-wide')

// End card scenery, from the wet-season coast sheets.
const manifest = JSON.parse(readFileSync(`${GAME}/public/assets/manifest.json`, 'utf8'))
const { palm, bush_hibiscus: hibiscus } = manifest.objects
const [grassX, grassY] = manifest.tiles.grass.frames[0]
crop('assets/sheets/objects/coast-summer.png', `crop=${palm.w * 2}:${palm.h}:${palm.frames[0].join(':')}`, 'palm')
crop('assets/sheets/objects/coast-summer.png', `crop=${hibiscus.w}:${hibiscus.h}:${hibiscus.frames[0].join(':')}`, 'hibiscus')
crop('assets/sheets/terrain/coast-summer.png', `crop=16:16:${grassX}:${grassY}`, 'grass')

// Mini-game icons: the 12×12 sprites that src/activities/art.tsx stores as text.
const art = readFileSync(`${GAME}/src/activities/art.tsx`, 'utf8')
const literal = (name) => Function(`return ${new RegExp(`const ${name}[^=]*= (\\{[\\s\\S]*?\\n\\})`).exec(art)[1]}`)()
const palette = literal('palette')
const sprites = literal('sprites')
for (const name of ['ravann', 'anana', 'diri', 'lamp']) {
  paint(name, 12, 12, (x, y) => palette[sprites[name][y]?.[x]])
}

// The tick on the "Correct!" sticker.
const tick = [
  '........xxx.', '.......xttx.', '......xttx..', 'xxx..xttx...', 'xttxxttx....', '.xttttx.....', '..xttx......', '...xx.......',
]
paint('tick', 12, 8, (x, y) => ({ x: '#1b2340', t: '#fff6dc' })[tick[y][x]])

// Tap burst: four 24×24 frames. A gold dot for the press, then a cream ring that grows and breaks up.
const INK = '#1b2340'
const PAPER = '#fff6dc'
const GOLD = '#f2b233'
const burst = [{ dot: 4 }, { ring: 6 }, { ring: 8.5 }, { ring: 10, broken: true }]
paint('burst', 96, 24, (x, y) => {
  const { dot = 0, ring = 0, broken } = burst[Math.floor(x / 24)]
  const dx = (x % 24) - 11.5
  const dy = y - 11.5
  const distance = Math.hypot(dx, dy)
  if (distance < dot) return GOLD
  if (dot && distance < dot + 1) return INK
  if (!ring || (broken && Math.min(Math.abs(dx), Math.abs(dy)) < 3)) return
  if (Math.abs(distance - ring) < 0.8) return PAPER
  if (Math.abs(distance - ring) < 1.7) return INK
})
