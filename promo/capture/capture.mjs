// Captures the promo gameplay clips from the current dist build. Usage: node capture.mjs [scene ...]
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { launch } from './browser.mjs'
import { scenes } from './clips.mjs'
import { freshSave, loadContent, root, startServer } from './game.mjs'
import { contactSheet } from './sheet.mjs'

const order = ['walk', 'dialog', 'words', 'sega', 'market', 'kitchen', 'festival',
  ...['cove', 'cane', 'creek', 'ridge', 'heights', 'junction', 'harbour'].map(id => `district-${id}`), 'map']
const out = resolve(root, 'promo/assets/clips')
const file = resolve(out, 'events.json')
const wanted = process.argv.slice(2)
const unknown = wanted.filter(name => !scenes[name])
if (unknown.length) throw new Error(`Unknown scenes: ${unknown.join(', ')}. Choose from ${Object.keys(scenes).join(', ')}`)

await access(resolve(root, 'dist/index.html'))
await mkdir(out, { recursive: true })
// A partial run keeps the events of clips it does not recapture.
const previous = wanted.length ? JSON.parse(await readFile(file, 'utf8').catch(() => '{}')) : {}
const content = await loadContent()
const { server, origin } = await startServer()
const session = await launch()
try {
  const initial = await freshSave(session.page, origin)
  const ctx = { ...session, origin, content, initial, out }
  const captured = {}
  for (const [name, scene] of Object.entries(scenes)) {
    if (wanted.length && !wanted.includes(name)) continue
    console.log(`capturing ${name}`)
    Object.assign(captured, await scene(ctx))
  }
  const all = { ...previous, ...captured }
  const events = Object.fromEntries(order.filter(name => all[name]).map(name => [name, all[name]]))
  await writeFile(file, `${JSON.stringify(events, null, 2)}\n`)
  await contactSheet(session.browser, out, events)
  console.log(`wrote ${Object.keys(captured).length} clips, events.json and contact-sheet.png to ${out}`)
} finally {
  await session.browser.close()
  await server.close()
}
