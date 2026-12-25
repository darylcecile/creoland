// Renders Tonette's own sound engine offline, the same way its panel's WAV button does
// (seeded Math.random, vary 0), but at 48 kHz and moved into the music's key.
import { length, originals, schedule, up } from './node_modules/tonette/shared-6WIHRHAR.js'
import { whole } from './node_modules/tonette/shared-DDXQ5YNY.js'

export const PRESET = 'Arcade'
const RATE = 48000
const TONIC = 440 // Tap lands on A4, the music's tonic.

// Tonette's panel seeds Math.random like this so each sound renders the same every time.
function repeatably(action) {
  const random = Math.random
  let seed = 1
  Math.random = () => (seed = seed * 48271 % 2147483647) / 2147483647
  try {
    action()
  } finally {
    Math.random = random
  }
}

// Tonette tunes every sound to a major pentatonic scale on Tap's pitch. This finds the
// (fractional) transpose that puts the sound's scale step exactly on equal-tempered A major.
function intoKey(sound, tap) {
  const steps = Math.round(12 * Math.log2(sound.pitch / tap))
  return 12 * Math.log2(TONIC * 2 ** (steps / 12) / sound.pitch)
}

// Air-style noise that swells to a peak at 0.29 s and is gone by 0.4 s.
const whoosh = { tone: 0, click: 0.7, clickTone: 1800, clickLength: 400, swell: 0.8, volume: 0.5 }

const typing = [0, 2, -3, 4, -5] // pentatonic neighbours: A3 B3 F#3 C#4 E3
const jobs = [
  ['like'], ['tap'], ['select'], ['dialog'], ['open'], ['expand'], ['success'], ['accept'], ['achievement'], ['add'],
  ...typing.map((by, i) => [`type-${i + 1}`, 'type', by]),
  ['swipe'], ['step'],
  ...Array.from({ length: 7 }, (_, n) => [`rate-${n + 1}`, 'rate', up('rate', n).transpose]),
  ['notify'], ['receive'], ['complete'],
]

async function render(sound, transpose) {
  const ctx = new OfflineAudioContext(2, Math.ceil((length(sound) + 0.02) * RATE), RATE)
  repeatably(() => schedule(ctx, { ...sound, vary: 0 }, 0, { transpose }))
  const buffer = await ctx.startRendering()
  return [buffer.getChannelData(0), buffer.getChannelData(1)]
}

export async function renderSfx(preset = PRESET) {
  const set = whole(originals, { preset })
  const sounds = {}
  for (const [file, name = file, by = 0] of jobs) {
    const sound = set[name]
    const transpose = intoKey(sound, set.tap.pitch) + by
    const pitch = sound.pitch * 2 ** (transpose / 12)
    sounds[file] = { channels: await render(sound, transpose), name, pitch, notes: sound.notes, interval: sound.interval }
  }
  sounds.whoosh = { channels: await render(whoosh, 0), name: 'custom (Air style)' }
  return { preset, tap: set.tap.pitch, sounds }
}
