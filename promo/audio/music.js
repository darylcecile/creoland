// Renders one stem of the music in an OfflineAudioContext. Runs in headless Chromium (see build.mjs).
import { bars, chordAt, chordTones, crashes, downsweeps, eventsOf, fadeOut, hz, notesOf, risers, tempo, timeOf } from './score.js'

const RATE = 48000
const FRAMES = tempo.duration * RATE
const STEP = tempo.bar / tempo.steps
const QUIET = 0.0001

// mulberry32: every bit of noise comes from a fixed seed.
function seeded(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

function noise(ctx, random, seconds, shape = () => 1) {
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * RATE), RATE)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (random() * 2 - 1) * shape(i)
  return buffer
}

// Stereo room: decaying noise that darkens as it fades (like Tonette's room).
function room(ctx, random, seconds) {
  const frames = Math.ceil(seconds * RATE)
  const buffer = ctx.createBuffer(2, frames, RATE)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let smooth = 0
    for (let i = 0; i < frames; i++) {
      const left = 1 - i / frames
      smooth += (random() * 2 - 1 - smooth) * (0.2 + 0.7 * left)
      data[i] = smooth * Math.exp(-6.9 * i / frames) * left
    }
  }
  return buffer
}

// Band-limited pulse wave with the given duty cycle (0.5 is square).
function pulse(ctx, duty) {
  const real = Float32Array.from({ length: 128 }, (_, n) => n ? Math.sin(n * Math.PI * duty) / n : 0)
  return ctx.createPeriodicWave(real, new Float32Array(128))
}

// The 4-bit stepped triangle of a console's bass channel: 32 steps, 15 down to 0 and back up.
function steppedTriangle(ctx) {
  const size = 4096
  const steps = Array.from({ length: 32 }, (_, i) => i < 16 ? 15 - i : i - 16)
  const wave = Array.from({ length: size }, (_, i) => steps[Math.floor(i * 32 / size)] / 7.5 - 1)
  const real = new Float32Array(64)
  const imag = new Float32Array(64)
  for (let n = 1; n < 64; n++)
    for (let i = 0; i < size; i++) {
      real[n] += wave[i] * Math.cos(2 * Math.PI * n * i / size) * 2 / size
      imag[n] += wave[i] * Math.sin(2 * Math.PI * n * i / size) * 2 / size
    }
  return ctx.createPeriodicWave(real, imag)
}

function createMix(ctx, seed) {
  const random = seeded(seed)
  const out = ctx.createGain()
  out.gain.setValueAtTime(1, fadeOut.from)
  out.gain.linearRampToValueAtTime(0, fadeOut.to)
  out.connect(ctx.destination)
  const reverb = ctx.createConvolver()
  reverb.buffer = room(ctx, seeded(7), 1.6)
  reverb.connect(out)
  const mix = { ctx, out, reverb, random, waves: { square: pulse(ctx, 0.5), quarter: pulse(ctx, 0.25), triangle: steppedTriangle(ctx) } }
  mix.white = noise(ctx, random, 2)
  // The game's maravann: noise × sin(i / 160), a rattle of seeds.
  mix.rattle = noise(ctx, random, 2, i => Math.sin(i / 160))
  return mix
}

// A channel strip: gain → pan → mix, with optional reverb and ping-pong echo sends.
function channel(mix, { gain = 1, pan = 0, wet = 0, echo = 0 }) {
  const { ctx } = mix
  const input = ctx.createGain()
  input.gain.value = gain
  const panner = ctx.createStereoPanner()
  panner.pan.value = pan
  input.connect(panner).connect(mix.out)
  if (wet) panner.connect(level(ctx, wet)).connect(mix.reverb)
  if (echo) panner.connect(level(ctx, echo)).connect(pingPong(mix))
  return input
}

function level(ctx, value) {
  const gain = ctx.createGain()
  gain.gain.value = value
  return gain
}

// Echo two triplet steps later, bouncing left and right.
function pingPong(mix) {
  const { ctx } = mix
  const input = ctx.createGain()
  const left = ctx.createDelay(1)
  const right = ctx.createDelay(1)
  left.delayTime.value = right.delayTime.value = 2 * STEP
  const tone = filter(ctx, 'lowpass', 2800)
  const merger = ctx.createChannelMerger(2)
  input.connect(tone).connect(left)
  left.connect(merger, 0, 0)
  left.connect(right)
  right.connect(merger, 0, 1)
  right.connect(level(ctx, 0.32)).connect(left)
  merger.connect(mix.out)
  merger.connect(level(ctx, 0.3)).connect(mix.reverb)
  return input
}

function envelope(ctx, t, peak, decay, attack = 0.002) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(peak, t + attack)
  gain.gain.exponentialRampToValueAtTime(QUIET, t + attack + decay)
  return gain
}

function oscillator(ctx, t, end, { wave, from, to, fall = 0, detune = 0 }) {
  const osc = ctx.createOscillator()
  if (wave) osc.setPeriodicWave(wave)
  osc.frequency.setValueAtTime(from, t)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + fall)
  osc.detune.value = detune
  osc.start(t)
  osc.stop(end)
  return osc
}

function filter(ctx, type, frequency, q = 0.7) {
  const node = ctx.createBiquadFilter()
  node.type = type
  node.frequency.value = frequency
  node.Q.value = q
  return node
}

function burst(mix, dest, t, { from = 0, length, peak, type = 'bandpass', frequency, q = 1, buffer = mix.white }) {
  const { ctx } = mix
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = true
  source.connect(filter(ctx, type, frequency, q)).connect(envelope(ctx, t, peak, length, 0.001)).connect(dest)
  source.start(t, from)
  source.stop(t + length + 0.01)
}

// ---- Séga percussion: the game's three sounds, fuller ----

function kick(mix, dest, t, velocity) {
  const { ctx } = mix
  oscillator(ctx, t, t + 0.25, { from: 160, to: 55, fall: 0.07 }).connect(envelope(ctx, t, velocity, 0.22)).connect(dest)
}

// Game: sine 210 → 76 Hz over 90 ms, "Boom". Adds a second mode, skin noise and a rim slap.
function ravann(mix, dest, t, char, scale = 1) {
  const { ctx } = mix
  const slap = char === 's' || char === 'S'
  const velocity = { O: 1, B: 0.8, b: 0.5, S: 0.85, s: 0.5 }[char] * scale
  const [from, to, fall, decay] = slap ? [420, 190, 0.03, 0.09] : [210, 76, 0.09, char === 'O' ? 0.42 : 0.26]
  oscillator(ctx, t, t + decay + 0.01, { from, to, fall }).connect(envelope(ctx, t, velocity, decay)).connect(dest)
  oscillator(ctx, t, t + decay, { from: from * 1.52, to: to * 1.52, fall }).connect(envelope(ctx, t, velocity * 0.3, decay * 0.4)).connect(dest)
  burst(mix, dest, t, { from: mix.random(), length: slap ? 0.06 : 0.035, peak: velocity * (slap ? 0.9 : 0.35), frequency: slap ? 2600 : 900, q: 1.2 })
}

// Game: rattling noise, "Sha". Shaped as a swish, shaken left and right.
function maravann(mix, dest, t, velocity) {
  const { ctx } = mix
  const source = ctx.createBufferSource()
  source.buffer = mix.rattle
  const bright = filter(ctx, 'peaking', 6500, 0.8)
  bright.gain.value = 5
  source.connect(filter(ctx, 'highpass', 1800)).connect(bright).connect(envelope(ctx, t, velocity, 0.13, 0.012)).connect(dest)
  source.start(t, mix.random() * 1.7)
  source.stop(t + 0.16)
}

// Game: partials 1470 / 2310 / 3640 Hz, "Ting". Adds a beating twin, a fourth partial and the stick's click.
function triyang(mix, dest, t, char, velocity) {
  const { ctx } = mix
  const open = char === 'T'
  const ring = open ? 0.45 : 0.07
  const partials = [[1470, 1], [1473.5, 0.45], [2310, 0.55], [3640, 0.35], [5180, 0.12]]
  partials.forEach(([frequency, share], i) => {
    oscillator(ctx, t, t + ring + 0.01, { from: frequency })
      .connect(envelope(ctx, t, velocity * share * (open ? 0.18 : 0.16), ring / (1 + i * 0.4), 0.001)).connect(dest)
  })
  burst(mix, dest, t, { from: mix.random(), length: 0.006, peak: velocity * 0.25, type: 'highpass', frequency: 6000 })
}

function crash(mix, dest, t, peak, length = 1.6) {
  burst(mix, dest, t, { from: mix.random(), length, peak, type: 'highpass', frequency: 3200, q: 0.5 })
  burst(mix, dest, t, { from: mix.random(), length: 0.25, peak: peak * 0.6, frequency: 900, q: 0.8 })
}

// Noise and an A3 → A5 pulse sweep, rising into `to`.
function riser(mix, dest, from, to, peak = 0.5) {
  const { ctx } = mix
  const source = ctx.createBufferSource()
  source.buffer = mix.white
  source.loop = true
  const band = filter(ctx, 'bandpass', 350, 1.4)
  band.frequency.setValueAtTime(350, from)
  band.frequency.exponentialRampToValueAtTime(9000, to)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.001, from)
  gain.gain.exponentialRampToValueAtTime(peak, to - 0.004)
  gain.gain.linearRampToValueAtTime(0, to)
  source.connect(band).connect(gain).connect(dest)
  source.start(from, mix.random())
  source.stop(to + 0.01)
  const tone = oscillator(ctx, from, to + 0.01, { wave: mix.waves.quarter, from: hz('A3'), to: hz('A5'), fall: to - from })
  tone.connect(filter(ctx, 'lowpass', 2500)).connect(level(ctx, 0.25)).connect(gain)
}

function downsweep(mix, dest, t, length) {
  const { ctx } = mix
  const source = ctx.createBufferSource()
  source.buffer = mix.white
  source.loop = true
  const band = filter(ctx, 'bandpass', 7000, 1.2)
  band.frequency.setValueAtTime(7000, t)
  band.frequency.exponentialRampToValueAtTime(300, t + length)
  source.connect(band).connect(envelope(ctx, t, 0.5, length, 0.01)).connect(dest)
  source.start(t, mix.random())
  source.stop(t + length + 0.02)
}

// ---- Pitched parts ----

function bassNote(mix, dest, t, length, note, velocity = 1) {
  const { ctx } = mix
  const end = t + length
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(velocity, t + 0.004)
  gain.gain.setTargetAtTime(velocity * 0.75, t + 0.004, 0.06)
  gain.gain.setTargetAtTime(0, end - 0.02, 0.012)
  oscillator(ctx, t, end + 0.1, { wave: mix.waves.triangle, from: hz(note) }).connect(filter(ctx, 'lowpass', 2400)).connect(gain).connect(dest)
}

// A short 25% pulse chord with a closing filter. `voices` are three panned channels.
function pluck(mix, voices, t, notes, { velocity, length }) {
  const { ctx } = mix
  notes.forEach((note, i) => {
    const tone = filter(ctx, 'lowpass', 4200)
    tone.frequency.setValueAtTime(4200, t)
    tone.frequency.exponentialRampToValueAtTime(1300, t + length)
    oscillator(ctx, t, t + length + 0.03, { wave: mix.waves.quarter, from: hz(note), detune: (i - 1) * 5 })
      .connect(tone).connect(envelope(ctx, t, velocity, length, 0.003)).connect(voices[i % voices.length])
  })
}

function pad(mix, voices, t, length, notes) {
  const { ctx } = mix
  notes.forEach((note, i) => {
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.08, t + 0.3)
    gain.gain.setTargetAtTime(0, t + length - 0.05, 0.03)
    oscillator(ctx, t, t + length + 0.2, { wave: mix.waves.square, from: hz(note), detune: (i - 1) * 6 })
      .connect(filter(ctx, 'lowpass', 1600)).connect(gain).connect(voices[i % voices.length])
  })
}

// Square lead with a gentle delayed vibrato.
function leadNote(mix, dest, t, length, note, velocity = 1) {
  const { ctx } = mix
  const end = t + length
  const osc = oscillator(ctx, t, end + 0.15, { wave: mix.waves.square, from: hz(note) })
  const vibrato = oscillator(ctx, t, end + 0.15, { from: 5.5 })
  const depth = ctx.createGain()
  depth.gain.setValueAtTime(0, t + 0.15)
  depth.gain.linearRampToValueAtTime(length > 0.3 ? 14 : 0, t + 0.4)
  vibrato.connect(depth).connect(osc.detune)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(velocity, t + 0.005)
  gain.gain.setTargetAtTime(velocity * 0.7, t + 0.005, 0.08)
  gain.gain.setTargetAtTime(0, end - 0.03, 0.02)
  osc.connect(filter(ctx, 'lowpass', 5000, 0.5)).connect(gain).connect(dest)
}

// Glockenspiel: a bar's inharmonic partials, the higher ones dying first.
function bellNote(mix, dest, t, note, velocity = 1) {
  const { ctx } = mix
  const ring = 1.3
  for (const [times, share, lasts] of [[1, 1, 1], [2.76, 0.3, 0.35], [5.4, 0.12, 0.18], [8.93, 0.05, 0.1]])
    oscillator(ctx, t, t + ring * lasts + 0.01, { from: hz(note) * times })
      .connect(envelope(ctx, t, velocity * share, ring * lasts, 0.001)).connect(dest)
}

// ---- Stems ----

const each = (callback) => bars.forEach((bar, i) => callback(bar, i + 1, bar.dynamic ?? 1))

function drums(mix) {
  const kicks = channel(mix, { gain: 0.55 })
  const skins = channel(mix, { gain: 0.72, pan: -0.08, wet: 0.08 })
  const shakers = [channel(mix, { gain: 0.42, pan: -0.5, wet: 0.1 }), channel(mix, { gain: 0.42, pan: 0.5, wet: 0.1 })]
  const metal = channel(mix, { gain: 0.4, pan: 0.4, wet: 0.22 })
  const air = channel(mix, { gain: 0.32, wet: 0.25 })
  const shake = { M: 1, a: 0.7, m: 0.45 }
  each(({ drums: part }, bar, dynamic) => {
    const at = step => timeOf(bar, step)
    const scale = (part.level ?? 1) * dynamic
    for (const { char, step } of eventsOf(part.kick)) kick(mix, kicks, at(step), (char === 'K' ? 1 : 0.6) * dynamic)
    for (const { char, step } of eventsOf(part.ravann)) ravann(mix, skins, at(step), char, dynamic)
    eventsOf(part.maravann).forEach(({ char, step }, i) => maravann(mix, shakers[i % 2], at(step), shake[char] * scale))
    for (const { char, step } of eventsOf(part.triyang)) triyang(mix, metal, at(step), char, scale)
  })
  for (const { at, level: peak, length } of crashes) crash(mix, air, at, peak, length)
  for (const { from, to } of risers) riser(mix, air, from, to)
  for (const { at, length } of downsweeps) downsweep(mix, air, at, length)
}

function bass(mix) {
  const dest = channel(mix, { gain: 0.32 })
  each(({ bass: pattern = '' }, bar, dynamic) => {
    ;[...pattern].forEach((char, step) => {
      if (char === '-' || char === '.') return
      let steps = 1
      while (pattern[step + steps] === '-') steps++
      const chord = chordTones[chordAt(bar, step)]
      const note = char === 'F' ? chord.fifth : char === 'O' ? octaveUp(chord.root) : chord.root
      const held = steps >= 6
      bassNote(mix, dest, timeOf(bar, step), steps * STEP * (held ? 0.97 : 0.85), note, (held ? 0.35 : 1) * dynamic)
    })
  })
}

const octaveUp = note => note.replace(/\d$/, octave => String(Number(octave) + 1))
const octaveDown = note => note.replace(/\d$/, octave => String(Number(octave) - 1))

function chords(mix) {
  const voices = [-0.55, 0, 0.55].map(pan => channel(mix, { gain: 0.45, pan, wet: 0.18 }))
  each(({ comp = '' }, bar, dynamic) => {
    for (const { char, step } of eventsOf(comp)) {
      const { voicing } = chordTones[chordAt(bar, step)]
      const t = timeOf(bar, step)
      if (char === 'P') pad(mix, voices, t, 6 * STEP, voicing)
      else if (char === 'X') pluck(mix, voices, t, [...voicing, octaveUp(voicing[0])], { velocity: dynamic, length: 0.9 })
      else pluck(mix, voices, t, voicing, { velocity: (char === 'x' ? 0.85 : 0.55) * dynamic, length: 0.16 })
    }
  })
}

function lead(mix) {
  const singer = channel(mix, { gain: 0.18, wet: 0.14, echo: 0.16 })
  const bells = channel(mix, { gain: 0.14, pan: -0.4, wet: 0.35 })
  const arps = channel(mix, { gain: 0.6, wet: 0.25, echo: 0.3 })
  each(({ lead: line = '', bell = '', arp = '', double }, bar, dynamic) => {
    for (const { note, step, steps } of notesOf(line || '-:12', bar)) {
      leadNote(mix, singer, timeOf(bar, step), steps * STEP, note, dynamic)
      if (double) leadNote(mix, singer, timeOf(bar, step), steps * STEP, octaveDown(note), 0.5 * dynamic)
    }
    for (const { note, step } of notesOf(bell || '-:12', bar)) bellNote(mix, bells, timeOf(bar, step), note, dynamic)
    for (const { note, step } of notesOf(arp || '-:12', bar))
      pluck(mix, [arps], timeOf(bar, step), [note], { velocity: (0.6 + step / 30) * dynamic, length: 0.35 })
  })
}

const stems = { drums, bass, chords, lead }
export const stemNames = Object.keys(stems)

export async function renderStem(name) {
  const ctx = new OfflineAudioContext(2, FRAMES, RATE)
  stems[name](createMix(ctx, 1 + stemNames.indexOf(name)))
  const buffer = await ctx.startRendering()
  return [buffer.getChannelData(0), buffer.getChannelData(1)]
}

// The music's own riser as a standalone 1.0 s effect, peaking at its end.
export async function renderRiser() {
  const ctx = new OfflineAudioContext(2, RATE, RATE)
  const mix = createMix(ctx, 11)
  mix.out.gain.cancelScheduledValues(0)
  riser(mix, channel(mix, {}), 0, 1, 0.5)
  const buffer = await ctx.startRendering()
  return [buffer.getChannelData(0), buffer.getChannelData(1)]
}
