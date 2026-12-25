import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { fps } from './browser.mjs'

const run = promisify(execFile)

// First, middle and last frame of a clip as 480×270 PNG data URLs.
async function thumbnails(file, duration, dir) {
  const last = Math.round(duration * fps) - 1
  const frames = [0, Math.floor(last / 2), last]
  const pattern = join(dir, 'frame-%d.png')
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-vf',
    `select='${frames.map(n => `eq(n\\,${n})`).join('+')}',scale=480:270:flags=area`, '-fps_mode', 'passthrough', pattern])
  return Promise.all(frames.map(async (n, i) => ({
    t: (n / fps).toFixed(2),
    src: `data:image/png;base64,${(await readFile(join(dir, `frame-${i + 1}.png`))).toString('base64')}`,
  })))
}

export async function contactSheet(browser, dir, clips) {
  const scratch = await mkdtemp(join(tmpdir(), 'creoland-sheet-'))
  try {
    const rows = []
    for (const [name, { duration }] of Object.entries(clips)) {
      const cells = (await thumbnails(resolve(dir, `${name}.mp4`), duration, scratch))
        .map(({ t, src }) => `<figure><img src="${src}"><figcaption>${t} s</figcaption></figure>`).join('')
      rows.push(`<section><h2>${name} · ${duration.toFixed(2)} s</h2><div>${cells}</div></section>`)
    }
    const page = await browser.newPage({ viewport: { width: 1484, height: 600 }, deviceScaleFactor: 1 })
    await page.setContent(`<style>
      body { margin: 0; padding: 8px; background: #1b2340; color: #fff6dc; font: 15px system-ui }
      h2 { margin: 6px 0; font-size: 16px } div { display: flex; gap: 8px }
      figure { margin: 0 } img { display: block; width: 480px; height: 270px } figcaption { opacity: .7 }
    </style>${rows.join('')}`)
    await page.screenshot({ path: resolve(dir, 'contact-sheet.png'), fullPage: true })
    await page.close()
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
}
