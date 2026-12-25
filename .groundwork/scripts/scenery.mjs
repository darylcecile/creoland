// Visual fixtures only. Run with Bun against an existing dist build.
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { access, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { preview } from 'vite'
import { content } from '../../src/game/content/index.ts'

const dir = resolve(process.env.GROUNDWORK_EVIDENCE_DIR)
const session = `scenery-${randomUUID().slice(0, 12)}`
const run = promisify(execFile)
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('AGENT_BROWSER_')))
env.AGENT_BROWSER_CONFIG = resolve(dir, 'scenery-browser.json')
env.AGENT_BROWSER_DEFAULT_TIMEOUT = '6000'

async function browser(...args) {
  const timeout = args[0] === 'screenshot' ? 60000 : 12000
  const { stdout } = await run('agent-browser', ['--session', session, ...args], { env, timeout })
  return stdout
}

const story = content.quests.filter(q => q.kind === 'main')
function fixture(initial, district, season) {
  const chapter = story.findIndex(q => q.steps[0].districtId === district.id)
  if (chapter < 0) throw new Error(`Missing opening chapter for ${district.id}`)
  const previous = story.slice(0, chapter)
  const riding = district.id === 'heights' || district.id === 'harbour'
  // Season changes every four turns. Only discoveries and chapters contribute here.
  const currentSeason = Math.floor(chapter / 4) % 2 ? 'wet' : 'dry'
  const count = currentSeason === season ? 0 : 4 - chapter % 4
  return {
    ...initial, seed: 20261225, season,
    player: { ...initial.player, districtId: district.id, position: null, xp: district.minXp,
      riding, bicycle: riding ? 'owned' : 'none' },
    visited: content.districts.filter(d => d.minXp <= district.minXp).map(d => d.id),
    completed: previous.map(q => q.id),
    questSteps: Object.fromEntries(previous.map(q => [q.id, q.steps.length])),
    discovered: content.discoveries.slice(0, count).map(d => d.id),
  }
}

async function capture(district, save, width, height) {
  const file = `${district.id}-${save.season}-${width}x${height}.png`
  console.log(file)
  await browser('wait', '--fn', `(() => {
    const canvas = document.querySelector('canvas')
    if (!canvas?.width || innerWidth !== ${width} || innerHeight !== ${height}) return false
    if (document.querySelector('.locality strong')?.textContent !== ${JSON.stringify(district.name)} ||
        !document.querySelector('.location img[alt="${save.season} season"]') ||
        !document.querySelector('.objective') || document.fonts.status !== 'loaded' ||
        ![...document.images].every(img => img.complete && img.naturalWidth)) return false
    if (JSON.parse(localStorage.getItem('creoland:profile:Player'))?.seed !== ${save.seed}) return false
    // The renderer paints the gold quest marker only after decoding all three sheets.
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    return new Uint32Array(pixels.buffer).includes(0xff4ed3ff)
  })()`)
  await browser('screenshot', resolve(dir, file))
}

await access('dist/index.html')
await mkdir(dir, { recursive: true })
await writeFile(env.AGENT_BROWSER_CONFIG, '{}')
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false } })
try {
  const origin = `http://127.0.0.1:${server.httpServer.address().port}/`
  await browser('open', origin)
  await browser('wait', '.objective')
  const initial = JSON.parse(await browser('--json', 'eval', `JSON.parse(localStorage.getItem('creoland:profile:Player'))`)).data.result
  for (const district of content.districts) {
    const [width, height] = district.id === 'cove' ? [1152, 768] : [900, 700]
    await browser('set', 'viewport', String(width), String(height))
    for (const season of ['dry', 'wet']) {
      const save = fixture(initial, district, season)
      // Leave the game before replacing its save so unload handlers cannot overwrite it.
      await browser('open', `${origin}assets/manifest.json`)
      await browser('eval', `localStorage.setItem('creoland:profile:Player', JSON.stringify(${JSON.stringify(save)}))`)
      await browser('open', origin)
      await capture(district, save, width, height)
      if (district.kind === 'city' && season === 'wet') {
        await browser('set', 'viewport', '390', '844')
        await capture(district, save, 390, 844)
      }
    }
  }
} finally {
  await Promise.all([browser('close'), server.close()])
}
