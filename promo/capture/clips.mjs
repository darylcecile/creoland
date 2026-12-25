import { resolve } from 'node:path'
import { Clip, fps, step } from './browser.mjs'
import { box, fixture, open } from './game.mjs'

const frame = 1 / fps
const walking = 4.15 / fps
const riding = 7.8 / fps
const lina = 'dialog[open][aria-label="Lina"]'

// Steps the game without recording, for setup between clips.
async function idle(page, frames) {
  for (let i = 0; i < frames; i++) await step(page)
}

// Mouse down shows the pressed button for one frame; the click lands exactly at `time`.
async function tap(clip, selector, label, time, types = ['tap']) {
  await clip.until(time - frame)
  const target = await box(clip.page, selector)
  await clip.page.mouse.move(target.x + target.width / 2, target.y + target.height / 2)
  await clip.page.mouse.down()
  await clip.frame()
  await clip.page.mouse.up()
  for (const type of types) clip.event(type, label, target)
  return target
}

async function expectVisible(clip, selector) {
  await clip.frame()
  if (!await clip.page.locator(selector).first().isVisible()) throw new Error(`${clip.name}: ${selector} did not appear`)
}

// Stamps feedback with the time of the input that caused it, positioned on the feedback itself.
async function feedback(clip, selector, label, time) {
  await expectVisible(clip, selector)
  clip.event('correct', label, await box(clip.page, selector), time)
}

// Holds movement keys for a distance in tiles (diagonals count per axis) and records each frame.
async function travel(clip, route, speed) {
  const pressed = new Set()
  for (const [keys, tiles] of route) {
    for (const key of pressed) if (!keys.includes(key)) { await clip.page.keyboard.up(key); pressed.delete(key) }
    for (const key of keys) if (!pressed.has(key)) {
      await clip.page.keyboard.down(key)
      pressed.add(key)
      clip.event('key', `${key} down`)
    }
    const stride = keys.length > 1 ? speed / Math.SQRT2 : speed
    for (let i = Math.round(tiles / stride); i > 0; i--) await clip.frame()
  }
  for (const key of pressed) await clip.page.keyboard.up(key)
  clip.event('key', 'release')
}

function setup(ctx, name) {
  return new Clip(ctx, name, resolve(ctx.out, `${name}.mp4`))
}

// Scroll a panel so `anchor` sits just below its top edge.
async function scrollTo(page, anchor) {
  await page.evaluate(selector => {
    const scroller = document.querySelector('dialog .scroll')
    const target = document.querySelector(selector)
    scroller.scrollTop += target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 10
  }, anchor)
}

// Keep the invisible mouse away from buttons so nothing shows a hover state before a tap.
const rest = page => page.mouse.move(4, 270)

// Walk along the shore of Coconut Cove to Lina, greet her, then thank her for the notebook.
async function story(ctx) {
  const { page, content, initial, origin } = ctx
  // Enter from the road to Cane Crossroads, between the residents on the road and the beach.
  await open(page, origin, fixture(content, initial, 'cove', { position: { x: 52, y: 22.5, facing: 'left' } }))
  await rest(page)
  const results = {}

  const walk = setup(ctx, 'walk')
  await travel(walk, [[['ArrowLeft'], 19.4], [['ArrowLeft', 'ArrowUp'], 1.4], [['ArrowLeft'], 0.1]], walking)
  await walk.until(walk.t + 1.0)
  results.walk = await walk.end()

  const dialog = setup(ctx, 'dialog')
  await tap(dialog, '.hud .interact[aria-label="Lina"]', 'Talk to Lina', 0.5, ['tap', 'dialog-open'])
  await expectVisible(dialog, `${lina} .reply-choose[aria-label="Choose Bonzour!"]`)
  await rest(page)
  await tap(dialog, `${lina} .reply-choose[aria-label="Choose Bonzour!"]`, 'Bonzour!', 2.0)
  await feedback(dialog, `${lina} .success [aria-label="Correct"]`, 'Bonzour!', 2.0)
  await dialog.until(6.0)
  results.dialog = await dialog.end()

  await page.getByText('Continue', { exact: true }).click()
  await page.locator(`${lina} input[aria-label="Your name"]`).fill('Zoë')
  await page.getByText('Introduce myself', { exact: true }).click()
  await page.locator(`${lina} input[aria-label="Reply in Kreol"]`).fill('Wi!')
  await page.getByText('Check', { exact: true }).click()
  await page.getByText('Continue', { exact: true }).click()
  await page.waitForSelector(`${lina} .story-line .bilingual-words`)
  await rest(page)
  await idle(page, 3)

  const words = setup(ctx, 'words')
  const line = `${lina} .story-line`
  await tap(words, `${line} .bilingual-words`, 'Words', 0.5)
  const word = `${line} .kreol-word[aria-label="Listen to kaye-la"]`
  await expectVisible(words, word)
  await tap(words, word, 'kaye-la', 1.2, ['tap', 'tooltip'])
  await expectVisible(words, '#word-meaning')
  words.events.at(-1).label = `kaye-la: ${await page.locator('#word-meaning').innerText()}`
  const field = `${lina} input[aria-label="Reply in Kreol"]`
  const input = await tap(words, field, 'Reply field', 3.0)
  let time = 3.4
  for (const key of 'Mersi') {
    await words.until(time)
    await page.keyboard.press(key)
    words.event('key', key, input)
    time += 1 / 6
  }
  await words.until(4.6)
  await page.keyboard.press('Enter')
  words.event('key', 'Enter', input)
  await feedback(words, `${lina} .success [aria-label="Correct"]`, 'Mersi', 4.6)
  await words.until(7.5)
  results.words = await words.end()
  return results
}

async function openActivity(ctx, district, title, anchor) {
  const { page, content, initial, origin } = ctx
  await open(page, origin, fixture(content, initial, district))
  await page.click('.hud button[aria-label="Journal"]')
  await page.click('dialog .tabs button:text-is("Activities")')
  await page.getByRole('button', { name: title }).click()
  if (await page.locator('dialog button:text-is("Show cues")').count()) await page.click('dialog button:text-is("Show cues")')
  await scrollTo(page, anchor)
  await rest(page)
  await idle(page, 3)
}

// Taps that finish a round swap in the result screen; scroll it into view like a player would.
async function finish(clip, selector, label, time, type = 'tap') {
  await tap(clip, selector, label, time, [type])
  await clip.page.waitForSelector('dialog .isle-win')
  await scrollTo(clip.page, 'dialog .isle-heading')
  await feedback(clip, 'dialog .isle-win', 'Round complete!', time)
}

const prompt = page => page.locator('dialog .isle-phrase strong').innerText()

async function market(ctx) {
  await openActivity(ctx, 'cove', 'Market run', 'dialog .isle-games > b')
  const clip = setup(ctx, 'market')
  const order = [...(await prompt(ctx.page)).matchAll(/(Donn mwa|ek) (enn|de|trwa|kat|sink) (\p{L}+)/gu)]
  const counts = { enn: 1, de: 2, trwa: 3, kat: 4, sink: 5 }
  let time = 0.5
  for (const [, , count, item] of order) {
    for (let i = 0; i < counts[count]; i++, time += 0.5) {
      await tap(clip, `dialog .isle-item button[aria-label^="Add ${item},"]`, item, time)
    }
  }
  await finish(clip, 'dialog button:text-is("Check basket")', 'Check basket', time)
  await clip.until(time + 1.5)
  return { market: await clip.end() }
}

async function kitchen(ctx) {
  await openActivity(ctx, 'cove', 'Island kitchen', 'dialog .isle-games > .isle-grid')
  const clip = setup(ctx, 'kitchen')
  const layers = (await prompt(ctx.page)).replace(/^Met |\.$/g, '').split(', apre ')
  let time = 0.5
  for (const layer of layers) {
    await tap(clip, `dialog .isle-item button[aria-label="Add ${layer}"]`, layer, time)
    time += 0.5
  }
  await finish(clip, 'dialog button:text-is("Flip onto plate")', 'Flip onto plate', time)
  await clip.until(time + 1.5)
  return { kitchen: await clip.end() }
}

// The prompt names a row and column in Kreol; the board buttons are labelled in English.
const rows = { lao: 'top', omilie: 'middle', anba: 'bottom' }
const columns = { agos: 'left', omilie: 'centre', adrwat: 'right' }
function cell(text) {
  const place = /(\p{L}+), (\p{L}+)\.$/u.exec(text)
  return place ? `${rows[place[1]]} ${columns[place[2]]}` : 'centre'
}

async function festival(ctx) {
  await openActivity(ctx, 'cove', 'Festival days', 'dialog .isle-games > b')
  const clip = setup(ctx, 'festival')
  const total = Number(/\/(\d+)/.exec(await ctx.page.locator('dialog .isle-games > b').innerText())[1])
  let time = 0.5
  for (let i = 1; i <= total; i++, time += 0.5) {
    const label = cell(await prompt(ctx.page))
    if (i < total) await tap(clip, `dialog .isle-display button[aria-label="${label}"]`, label, time, ['tap', 'correct'])
    else await finish(clip, `dialog .isle-display button[aria-label="${label}"]`, label, time)
  }
  await clip.until(time + 1.4)
  return { festival: await clip.end() }
}

// Level 7 (Harbour City) has nine cues. Every pad tap lands on a 120 BPM beat.
async function sega(ctx) {
  await openActivity(ctx, 'harbour', 'Séga practice', 'dialog .isle-games > .isle-actions')
  const clip = setup(ctx, 'sega')
  const cues = await ctx.page.locator('dialog .isle-beats span').allInnerTexts()
  for (const [i, cue] of cues.entries()) {
    const pad = `dialog .isle-beats + .isle-grid > button[aria-label$="· ${cue}"]`
    const time = 0.5 * (i + 1)
    if (i < cues.length - 1) await tap(clip, pad, cue, time, ['pad'])
    else await finish(clip, pad, cue, time, 'pad')
  }
  await clip.until(0.5 * cues.length + 1.5)
  return { sega: await clip.end() }
}

async function map(ctx) {
  const { page, content, initial, origin } = ctx
  await open(page, origin, fixture(content, initial, 'cove'))
  await rest(page)
  const clip = setup(ctx, 'map')
  await tap(clip, '.hud button[aria-label="Map"]', 'Map', 0.5, ['tap', 'panel-open'])
  await expectVisible(clip, 'dialog .island')
  await rest(page)
  for (const [i, district] of content.districts.entries()) {
    clip.event('pin', `${i + 1} ${district.name}`, await box(page, `dialog .marker[aria-label="${district.name}"] span`), 0.5)
  }
  await clip.until(3.0)
  await clip.still(resolve(ctx.out, 'map.png'))
  const last = content.districts.at(-1).name
  await tap(clip, `dialog .marker[aria-label="${last}"]`, last, 3.5)
  await clip.until(4.5)
  return { map: await clip.end() }
}

// One short move per district in the wet season: start, facing, keys and distance in tiles.
// Routes keep at least a sprite's width from residents and landmarks.
const tours = {
  cove: { start: [48, 24.4, 'left'], route: [[['ArrowLeft', 'ArrowUp'], 6.45]] },
  cane: { start: [27, 18.9, 'down'], route: [[['ArrowDown'], 10.6]] },
  creek: { start: [31.4, 21.9, 'right'], route: [[['ArrowRight'], 9.6]] },
  ridge: { start: [26.6, 21.8, 'down'], route: [[['ArrowDown'], 12.5]] },
  heights: { start: [26.9, 9, 'down'], route: [[['ArrowDown'], 20]] },
  junction: { start: [20.8, 22.7, 'right'], route: [[['ArrowRight'], 12.5]] },
  harbour: { start: [7, 22.9, 'right'], route: [[['ArrowRight'], 23.4]] },
}

async function district(ctx, id) {
  const { page, content, initial, origin } = ctx
  const [x, y, facing] = tours[id].start
  await open(page, origin, fixture(content, initial, id, { position: { x, y, facing } }))
  await rest(page)
  const clip = setup(ctx, `district-${id}`)
  const ride = id === 'heights' || id === 'harbour'
  await travel(clip, tours[id].route, ride ? riding : walking)
  return { [`district-${id}`]: await clip.end() }
}

export const scenes = {
  story, market, kitchen, sega, festival, map,
  ...Object.fromEntries(Object.keys(tours).map(id => [`district-${id}`, ctx => district(ctx, id)])),
}
