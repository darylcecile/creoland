// Regenerates all promo audio: music + stems + music.json, Tonette SFX, voice clips, then the QA report.
// Usage: npm ci && npm run build   (inside promo/audio)
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { analyse } from './analyse.mjs'
import { ffmpeg, loudness } from './ffmpeg.mjs'
import { bars, crashes, fadeOut, hits, key, notesOf, risers, rolls, sections, tempo, timeOf } from './score.js'
import { encodeWav } from './wav.mjs'

const RATE = 48000
const MUSIC_LUFS = -16
const MUSIC_TRUE_PEAK = -1.5
const SFX_PEAK = -3 // dBFS, the loudest Tonette sound; the set keeps Tonette's own balance
const VOICE_LUFS = -16
const VOICE_TRUE_PEAK = -1

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '../..')
const assets = join(here, '../assets/audio')
const db = gain => 20 * Math.log10(gain)
async function renderInBrowser() {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    await page.route('http://audio.local/**', async route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><script type="module" src="/page.js"></script>' })
      route.fulfill({ contentType: 'text/javascript', body: await readFile(join(here, path)) })
    })
    await page.goto('http://audio.local/')
    await page.waitForFunction(() => window.render)
    const stemNames = await page.evaluate(() => window.render.stemNames)
    const stems = {}
    for (const name of stemNames) stems[name] = decode(await page.evaluate(name => window.render.stem(name), name))
    const riser = decode(await page.evaluate(() => window.render.riser()))
    const sfx = await page.evaluate(() => window.render.sfx())
    for (const sound of Object.values(sfx.sounds)) sound.channels = decode(sound.channels)
    return { stems, riser, sfx }
  } finally {
    await browser.close()
  }
}

function decode(channels) {
  return channels.map(text => {
    const bytes = Buffer.from(text, 'base64')
    return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4)
  })
}

const peakOf = channels => Math.max(...channels.map(data => data.reduce((max, x) => Math.max(max, Math.abs(x)), 0)))
const scaled = (channels, gain) => channels.map(data => data.map(x => x * gain))

async function writeWav(path, channels, format) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, encodeWav(channels, RATE, format))
}

// Stems are scaled together so they still sum to the pre-master mix, with 3 dB of headroom.
async function writeMusic(stems, scratch) {
  const names = Object.keys(stems)
  const frames = tempo.duration * RATE
  const mix = [0, 1].map(c => {
    const sum = new Float32Array(frames)
    for (const name of names) stems[name][c].forEach((x, i) => { sum[i] += x })
    return sum
  })
  const gain = 10 ** (-3 / 20) / Math.max(peakOf(mix), ...names.map(name => peakOf(stems[name])))
  for (const name of names) await writeWav(join(assets, 'stems', `${name}.wav`), scaled(stems[name], gain))
  const premaster = join(scratch, 'premaster.wav')
  await writeWav(premaster, scaled(mix, gain), 'float32')
  return master(premaster, join(assets, 'music.wav'))
}

// Sub-rumble high-pass, gentle bus compression, then gain and a latency-compensated limiter,
// repeated until loudness and true peak meet the targets.
async function master(input, output) {
  let gain = 0
  let ceiling = -2
  for (let pass = 1; pass <= 8; pass++) {
    const chain = [
      'highpass=f=25',
      'acompressor=threshold=0.125:ratio=2:attack=20:release=200:knee=2.8:detection=rms',
      `volume=${gain.toFixed(3)}dB`,
      `alimiter=limit=${(10 ** (ceiling / 20)).toFixed(4)}:attack=3:release=60:level=0:latency=1`,
    ].join(',')
    await ffmpeg(['-i', input, '-af', chain, '-bitexact', '-c:a', 'pcm_s24le', output])
    const result = await loudness(output)
    if (Math.abs(result.integrated - MUSIC_LUFS) <= 0.1 && result.truePeak <= MUSIC_TRUE_PEAK) return { ...result, gain, ceiling, passes: pass }
    gain += MUSIC_LUFS - result.integrated
    if (result.truePeak > MUSIC_TRUE_PEAK) ceiling -= result.truePeak - MUSIC_TRUE_PEAK + 0.1
  }
  throw new Error('Mastering did not reach the loudness and true-peak targets')
}

async function writeSfx({ sounds }, riser) {
  const tonette = Object.entries(sounds).filter(([file]) => file !== 'whoosh')
  const gain = 10 ** (SFX_PEAK / 20) / Math.max(...tonette.map(([, { channels }]) => peakOf(channels)))
  for (const [file, { channels }] of tonette) await writeWav(join(assets, 'sfx', `${file}.wav`), scaled(channels, gain))
  // The transitions are normalised on their own, to the same peak as the loudest Tonette sound.
  for (const [file, channels] of [['whoosh', sounds.whoosh.channels], ['riser-1s', riser]])
    await writeWav(join(assets, 'sfx', `${file}.wav`), scaled(channels, 10 ** (SFX_PEAK / 20) / peakOf(channels)))
  return db(gain)
}

// The game's own Kreol clips: 48 kHz stereo, silence trimmed (10 ms kept before, 50 ms after), loudness-normalised.
// "kaye-la" opens with 0.7 s of faint synthesis noise (-43 dB) and a pause, so its trim needs a higher threshold.
async function writeVoice(scratch) {
  const index = JSON.parse(await readFile(join(root, 'src/speech-index.json'), 'utf8'))
  const results = {}
  const clips = [['bonzour', 'bonzour'], ['kaye-la', 'kaye-la', -35], ['mersi', 'mersi'], ['bonzour-zot-tou', 'bonzour zot tou']]
  for (const [file, text, threshold = -45] of clips) {
    const trimmed = join(scratch, `${file}.wav`)
    const trim = `silenceremove=start_periods=1:start_threshold=${threshold}dB:start_silence=0.01`
    const tail = `silenceremove=start_periods=1:start_threshold=${threshold}dB:start_silence=0.05`
    await ffmpeg(['-i', join(root, 'public', index[text]), '-af',
      `aresample=${RATE},${trim},areverse,${tail},afade=t=in:d=0.02,areverse,afade=t=in:d=0.003`,
      '-ac', '2', '-c:a', 'pcm_f32le', trimmed])
    const before = await loudness(trimmed)
    const gain = Math.min(VOICE_LUFS - before.integrated, VOICE_TRUE_PEAK - 0.2 - before.truePeak)
    const output = join(assets, 'voice', `${file}.wav`)
    await mkdir(dirname(output), { recursive: true })
    await ffmpeg(['-i', trimmed, '-af', `volume=${gain.toFixed(3)}dB`, '-bitexact', '-c:a', 'pcm_s24le', output])
    results[file] = { source: `public/${index[text]}`, text, gain }
  }
  return results
}

function musicJson(mastered) {
  const beats = tempo.bars * 4
  return {
    file: 'music.wav',
    sampleRate: RATE, channels: 2, bitDepth: 24, duration: tempo.duration,
    bpm: tempo.bpm, meter: '4/4 with a 12/8 séga shuffle (3 triplet eighths per beat)', key, tuning: 'A4 = 440 Hz',
    beat: tempo.beat, bar: tempo.bar, triplet: tempo.beat / 3,
    loudness: { integratedLufs: mastered.integrated, truePeakDbtp: mastered.truePeak, rangeLu: mastered.range },
    sections: sections.map(({ name, from, to, energy }) => ({ name, start: (from - 1) * tempo.bar, end: to * tempo.bar, bars: [from, to], energy })),
    bars: bars.map(({ section, chords }, i) => ({ bar: i + 1, start: i * tempo.bar, section, chords: chords.split(' ') })),
    beats: Array.from({ length: beats }, (_, i) => ({ time: i * tempo.beat, bar: Math.floor(i / 4) + 1, beat: (i % 4) + 1 })),
    hits,
    crashes: crashes.map(({ at, level }) => ({ at, level })),
    risers: risers.map(({ from, to }) => ({ start: from, end: to })),
    rolls,
    breakdownArpeggio: notesOf(bars[12].arp, 13).map(({ note, step }) => ({ at: timeOf(13, step), note })),
    fadeOut: { start: fadeOut.from, end: fadeOut.to },
    leadRests: [
      { start: 0, end: 4, why: 'intro: only bell hints at 2.0 / 2.5 / 3.0, room for "Bonzour!" at 0.5' },
      { start: 28, end: 28.83, why: 'room for "Bonzour zot tou!" at 28.0' },
    ],
  }
}

const scratch = await mkdtemp(join(tmpdir(), 'creoland-audio-'))
try {
  console.log('Rendering music stems and SFX in headless Chromium…')
  const { stems, riser, sfx } = await renderInBrowser()
  console.log('Mastering music…')
  const mastered = await writeMusic(stems, scratch)
  await writeFile(join(assets, 'music.json'), JSON.stringify(musicJson(mastered), null, 2) + '\n')
  const sfxGain = await writeSfx(sfx, riser)
  const voice = await writeVoice(scratch)
  console.log(`Music ${mastered.integrated} LUFS, ${mastered.truePeak} dBTP after ${mastered.passes} passes`)
  await analyse({ assets, qa: join(here, 'qa'), mastered, sfx, sfxGain, voice })
} finally {
  await rm(scratch, { recursive: true, force: true })
}
