import { resolve } from 'node:path'
import { preview, runnerImport } from 'vite'
import { step } from './browser.mjs'

export const root = resolve(import.meta.dirname, '../..')
export const seed = 20261225
const key = 'creoland:profile:Player'

export async function startServer() {
  const server = await preview({ root, configFile: false, logLevel: 'warn',
    preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false } })
  return { server, origin: `http://127.0.0.1:${server.httpServer.address().port}/` }
}

export async function loadContent() {
  const { module } = await runnerImport(resolve(root, 'src/game/content/index.ts'), { root, configFile: false, logLevel: 'warn' })
  return module.content
}

// Same save shape as .groundwork/scripts/scenery.mjs: the opening chapter of a district in a chosen season.
export function fixture(content, initial, districtId, { season = 'wet', position = null, riding } = {}) {
  const story = content.quests.filter(q => q.kind === 'main')
  const district = content.districts.find(d => d.id === districtId)
  const chapter = story.findIndex(q => q.steps[0].districtId === district.id)
  const previous = story.slice(0, chapter)
  const bicycle = districtId === 'heights' || districtId === 'harbour'
  const currentSeason = Math.floor(chapter / 4) % 2 ? 'wet' : 'dry'
  const count = currentSeason === season ? 0 : 4 - chapter % 4
  return {
    ...initial, seed, season,
    player: { ...initial.player, districtId, position, xp: district.minXp,
      riding: riding ?? bicycle, bicycle: bicycle ? 'owned' : 'none' },
    visited: content.districts.filter(d => d.minXp <= district.minXp).map(d => d.id),
    completed: previous.map(q => q.id),
    questSteps: Object.fromEntries(previous.map(q => [q.id, q.steps.length])),
    discovered: content.discoveries.slice(0, count).map(d => d.id),
  }
}

export async function freshSave(page, origin) {
  await page.goto(origin)
  await page.waitForFunction(k => localStorage.getItem(k), key)
  return page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
}

// Leave the game before replacing its save so unload handlers cannot overwrite it.
export async function open(page, origin, save) {
  await page.goto(`${origin}assets/manifest.json`)
  await page.evaluate(([k, value]) => localStorage.setItem(k, value), [key, JSON.stringify(save)])
  await page.goto(origin)
  await page.waitForSelector('.hud .objective')
  await page.evaluate(() => document.fonts.ready)
  // The world only draws on virtual frames. Step until the sheets have decoded and the quest marker shows.
  for (let i = 0; i < 300; i++) {
    await step(page)
    const ready = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (document.fonts.status !== 'loaded' || ![...document.images].every(img => img.complete && img.naturalWidth)) return false
      const pixels = new Uint32Array(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.buffer)
      return new Set(pixels).size > 40 && pixels.includes(0xff4ed3ff)
    })
    if (ready) return
    await page.waitForTimeout(20)
  }
  throw new Error('The world did not finish loading')
}

export async function box(page, selector) {
  const element = page.locator(selector).first()
  await element.waitFor({ state: 'visible' })
  await element.scrollIntoViewIfNeeded()
  return element.boundingBox()
}
