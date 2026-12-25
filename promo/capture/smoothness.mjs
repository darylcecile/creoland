// Measures camera motion in the travel clips. Usage: node smoothness.mjs [clip ...]
// Each clip is decoded at 480×270, where one pixel is one world pixel (art is drawn at 4× in 1920×1080).
// For every pair of frames the camera step is the shift that best aligns the centre of the picture.
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { root } from './game.mjs'

const width = 480
const height = 270
const range = 8
// The centre of the picture, clear of the HUD in the corners.
const area = { x0: 120, x1: 360, y0: 50, y1: 200 }
const defaults = ['walk', ...['cove', 'cane', 'creek', 'ridge', 'heights', 'junction', 'harbour'].map(id => `district-${id}`)]

function decode(name) {
  const file = resolve(root, 'promo/assets/clips', `${name}.mp4`)
  const args = ['-loglevel', 'error', '-i', file, '-vf', `scale=${width}:${height}:flags=area,format=gray`, '-f', 'rawvideo', '-']
  return new Promise((done, fail) => {
    const ffmpeg = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'inherit'] })
    const chunks = []
    ffmpeg.stdout.on('data', chunk => chunks.push(chunk))
    ffmpeg.on('error', fail)
    ffmpeg.on('close', code => {
      if (code) return fail(new Error(`ffmpeg exited with ${code} for ${file}`))
      const data = Buffer.concat(chunks)
      const size = width * height
      done(Array.from({ length: data.length / size }, (_, i) => data.subarray(i * size, (i + 1) * size)))
    })
  })
}

function difference(a, b, dx, dy) {
  let sum = 0
  for (let y = area.y0; y < area.y1; y += 2) {
    const row = y * width
    const shifted = (y + dy) * width + dx
    for (let x = area.x0; x < area.x1; x += 2) sum += Math.abs(a[shifted + x] - b[row + x])
  }
  return sum
}

// The camera moved by (dx, dy) world pixels when the next frame matches this frame shifted by that amount.
function step(a, b) {
  let best = { dx: 0, dy: 0, sum: Infinity }
  for (let dy = -range; dy <= range; dy++) {
    for (let dx = -range; dx <= range; dx++) {
      const sum = difference(a, b, dx, dy)
      if (sum < best.sum) best = { dx, dy, sum }
    }
  }
  return best
}

const count = values => Object.entries(values.reduce((all, value) => ({ ...all, [value]: (all[value] ?? 0) + 1 }), {}))
  .sort(([a], [b]) => Number(a) - Number(b)).map(([value, n]) => `${value}px×${n}`).join(' ')

// Collapses step numbers into ranges, for example "1-3, 7".
function ranges(numbers) {
  const parts = []
  for (const n of numbers) {
    const last = parts.at(-1)
    if (last && last[1] === n - 1) last[1] = n
    else parts.push([n, n])
  }
  return parts.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(', ') || 'none'
}

async function measure(name) {
  const frames = await decode(name)
  const steps = frames.slice(1).map((frame, i) => step(frames[i], frame))
  const moving = steps.filter(s => s.dx || s.dy)
  const still = steps.flatMap((s, i) => (s.dx || s.dy ? [] : [i + 1]))
  const repeats = frames.slice(1).filter((frame, i) => frame.equals(frames[i])).length
  console.log(`${name}: ${frames.length} frames, camera moved in ${moving.length} of ${steps.length} steps, ` +
    `still at frames ${ranges(still)}, identical frames ${repeats}`)
  console.log(`  x steps ${count(moving.map(s => Math.abs(s.dx)))} | y steps ${count(moving.map(s => Math.abs(s.dy)))}`)
}

for (const name of process.argv.slice(2).length ? process.argv.slice(2) : defaults) await measure(name)
