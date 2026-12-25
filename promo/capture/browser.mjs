import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

export const fps = 30
// The renderer sizes its canvas in CSS pixels and picks an integer world scale from that size.
// 960×540 gives world scale 2; deviceScaleFactor 2 then doubles it with `image-rendering: pixelated`,
// so every art pixel is an exact 4×4 block at 1920×1080 and the HTML UI is twice as large.
export const viewport = { width: 960, height: 540 }
export const scale = 2

// Runs in the page before the game. Every clock the game reads becomes virtual, so each captured
// frame advances exactly 1/30 s no matter how long the screenshot takes.
function virtualTime() {
  const realTimeout = window.setTimeout.bind(window)
  const realFrame = window.requestAnimationFrame.bind(window)
  const origin = performance.now()
  const epoch = Date.now()
  let now = origin
  let ids = 0
  const timers = new Map()
  let frames = new Map()
  const schedule = repeat => (fn, delay = 0, ...args) => {
    const wait = Math.max(0, Number(delay) || 0)
    timers.set(++ids, { at: now + wait, fn, args, every: repeat ? Math.max(1, wait) : 0 })
    return ids
  }
  window.setTimeout = schedule(false)
  window.setInterval = schedule(true)
  window.clearTimeout = window.clearInterval = id => { timers.delete(id) }
  window.requestAnimationFrame = fn => { frames.set(++ids, fn); return ids }
  window.cancelAnimationFrame = id => { frames.delete(id) }
  performance.now = () => now
  Date.now = () => epoch + now - origin

  // The text caret blinks on real time; keep it steady so frames do not depend on capture speed.
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style')
    style.textContent = '* { caret-animation: manual !important }'
    document.head.append(style)
  })

  // Speech clips report `ended` after their real duration in virtual time and stay silent.
  HTMLMediaElement.prototype.play = function play() {
    return new Promise((resolve, reject) => {
      const start = () => {
        resolve()
        const length = Number.isFinite(this.duration) ? this.duration * 1000 : 600
        window.setTimeout(() => this.dispatchEvent(new Event('ended')), length)
      }
      if (this.readyState >= 1) return start()
      this.addEventListener('loadedmetadata', start, { once: true })
      this.addEventListener('error', () => reject(new DOMException('Load failed', 'NotSupportedError')), { once: true })
    })
  }

  function nextTimer(end) {
    let next
    for (const entry of timers) if (entry[1].at <= end && (!next || entry[1].at < next[1].at)) next = entry
    return next
  }

  async function step(ms) {
    const end = now + ms
    for (let entry = nextTimer(end); entry; entry = nextTimer(end)) {
      const [id, timer] = entry
      now = Math.max(now, timer.at)
      if (timer.every) timer.at += timer.every
      else timers.delete(id)
      try { if (typeof timer.fn === 'function') timer.fn(...timer.args) } catch (error) { console.error(error) }
      await Promise.resolve()
    }
    now = end
    const due = frames
    frames = new Map()
    for (const fn of due.values()) {
      try { fn(now) } catch (error) { console.error(error) }
    }
    // Let React commit and the compositor produce the frame before the screenshot.
    await new Promise(resolve => realFrame(() => realTimeout(resolve, 0)))
    return document.getAnimations().length
  }
  window.__virtual = { step }
}

export async function launch() {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, reducedMotion: 'no-preference' })
  await context.addInitScript(virtualTime)
  const page = await context.newPage()
  page.on('pageerror', error => console.error('page error:', error.message))
  const cdp = await context.newCDPSession(page)
  return { browser, page, cdp }
}

// Advances the game one frame. CSS animations would run on real time, so fail loudly if any exist.
export async function step(page) {
  const animations = await page.evaluate(ms => window.__virtual.step(ms), 1000 / fps)
  if (animations) throw new Error(`${animations} CSS animations would run on real time`)
}

// Without a scaled clip, CDP returns CSS-pixel screenshots even when the page renders at DPR 2.
export async function screenshot(cdp) {
  const clip = { x: 0, y: 0, ...viewport, scale }
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, clip })
  return Buffer.from(data, 'base64')
}

function encoder(file) {
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p,' +
      'setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv',
    '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '12', '-profile:v', 'high',
    '-r', String(fps), '-fps_mode', 'cfr', '-movflags', '+faststart', '-an', file]
  const ffmpeg = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = once(ffmpeg, 'close').then(([code]) => {
    if (code) throw new Error(`ffmpeg exited with ${code} for ${file}`)
  })
  return { ffmpeg, done }
}

// One clip: every frame advances virtual time by 1/30 s, then captures a lossless PNG for ffmpeg.
export class Clip {
  constructor(session, name, file) {
    Object.assign(this, session, { name, file, frames: 0, events: [], last: null })
    Object.assign(this, encoder(file))
  }

  get t() { return this.frames / fps }

  // Events take effect in the next captured frame, so they are stamped with that frame's time.
  event(type, label, box, t = this.t) {
    const point = box ? { x: Math.round((box.x + box.width / 2) * scale), y: Math.round((box.y + box.height / 2) * scale) } : {}
    this.events.push({ t: Number(t.toFixed(3)), type, ...point, label })
  }

  async frame() {
    await step(this.page)
    this.last = await screenshot(this.cdp)
    if (!this.ffmpeg.stdin.write(this.last)) await once(this.ffmpeg.stdin, 'drain')
    this.frames++
  }

  async until(seconds) {
    while (this.t < seconds - 1e-6) await this.frame()
  }

  async still(file) {
    await writeFile(file, this.last)
  }

  async end() {
    this.ffmpeg.stdin.end()
    await this.done
    return { duration: Number(this.t.toFixed(3)), fps, events: this.events }
  }
}
