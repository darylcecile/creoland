// Objective checks of the rendered audio, written to qa/report.md (+ report.json, waveform and spectrogram PNGs).
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ffmpeg, loudness } from './ffmpeg.mjs'
import { sections, tempo } from './score.js'
import { decodeWav } from './wav.mjs'

const STEMS = ['drums', 'bass', 'chords', 'lead']
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const db = value => value > 0 ? 20 * Math.log10(value) : -Infinity
const round = (value, places = 1) => Number(value.toFixed(places))

function noteOf(frequency) {
  const exact = 69 + 12 * Math.log2(frequency / 440)
  const midi = Math.round(exact)
  return { note: `${NOTES[midi % 12]}${Math.floor(midi / 12) - 1}`, cents: round((exact - midi) * 100, 2) }
}

function stats([left, right]) {
  let peak = 0, clipped = 0, sumL = 0, sumR = 0, lr = 0, ll = 0, rr = 0
  for (let i = 0; i < left.length; i++) {
    const l = left[i], r = right[i]
    peak = Math.max(peak, Math.abs(l), Math.abs(r))
    if (Math.abs(l) >= 0.9999) clipped++
    if (Math.abs(r) >= 0.9999) clipped++
    sumL += l; sumR += r; lr += l * r; ll += l * l; rr += r * r
  }
  const n = left.length
  return {
    samplePeakDbfs: round(db(peak), 2), clippedSamples: clipped,
    dcOffset: [sumL / n, sumR / n].map(v => Number(v.toExponential(2))),
    correlation: round(lr / Math.sqrt(ll * rr), 3),
  }
}

function slice(channels, rate, from, to) {
  return channels.map(data => data.subarray(Math.round(from * rate), Math.round(to * rate)))
}

const rms = channels => db(Math.sqrt(channels.reduce((sum, data) => sum + data.reduce((s, x) => s + x * x, 0), 0) / (channels.length * channels[0].length)))

// Energy flux = energy of the next 15 ms minus energy of the previous 15 ms; the onset is where it peaks.
// 15 ms spans a full period of the lowest note on a downbeat (D2, 13.6 ms), so waveform phase cannot move it.
function onsetFinder(channels, rate) {
  const energy = new Float64Array(channels[0].length + 1)
  for (let i = 0; i < channels[0].length; i++) energy[i + 1] = energy[i] + channels.reduce((s, data) => s + data[i] * data[i], 0)
  const window = Math.round(0.015 * rate)
  const hop = Math.round(0.00025 * rate)
  const span = (from, to) => energy[Math.min(Math.max(to, 0), energy.length - 1)] - energy[Math.min(Math.max(from, 0), energy.length - 1)]
  return (expected, search = 0.03) => {
    let best = -Infinity
    let at = expected
    for (let n = Math.round((expected - search) * rate); n <= (expected + search) * rate; n += hop) {
      const flux = span(n, n + window) - span(n - window, n)
      if (flux > best) [best, at] = [flux, n / rate]
    }
    return round((at - expected) * 1000, 2)
  }
}

// Lag (in samples) at which the mastered music best matches the sum of the stems.
function lag(a, b, rate, at) {
  const from = Math.round(at * rate)
  const length = Math.round(0.5 * rate)
  let best = -Infinity
  let lagAt = 0
  for (let shift = -96; shift <= 96; shift++) {
    let sum = 0
    for (let i = 0; i < length; i++) sum += a[from + i] * b[from + i + shift]
    if (sum > best) [best, lagAt] = [sum, shift]
  }
  return lagAt
}

async function images(assets, qa) {
  const files = [join(assets, 'music.wav'), ...STEMS.map(name => join(assets, 'stems', `${name}.wav`))]
  const colours = ['0x1b2340', '0xf0644f', '0x0f5a5e', '0xf2b233', '0x6b4fa0']
  const rows = files.map((_, i) =>
    `[${i}]showwavespic=s=1920x220:colors=${colours[i]},drawgrid=w=128:h=ih:t=1:c=0x888888@0.9,drawgrid=w=1920:h=ih:t=2:c=0x000000[w${i}]`)
  await ffmpeg([...files.flatMap(file => ['-i', file]), '-filter_complex',
    `${rows.join(';')};${files.map((_, i) => `[w${i}]`).join('')}vstack=inputs=${files.length},format=rgb24`, '-frames:v', '1', join(qa, 'waveform.png')])
  await ffmpeg(['-i', files[0], '-lavfi', 'showspectrumpic=s=1800x900:mode=combined:color=intensity:scale=log:fscale=log:legend=1:drange=100',
    join(qa, 'spectrogram.png')])
}

// ffmpeg astats over both channels: a cross-check of the sample-level numbers above.
async function astats(file) {
  const log = await ffmpeg(['-i', file, '-af', 'astats=measure_perchannel=none', '-f', 'null', '-'])
  const value = name => Number(log.match(new RegExp(`${name}:\\s+(-?[\\d.e+-]+)`))?.[1])
  return { dcOffset: value('DC offset'), peakDb: value('Peak level dB'), flatFactor: value('Flat factor'), peakCount: value('Peak count') }
}

export async function analyse({ assets, qa, mastered, sfx, sfxGain, voice }) {
  await mkdir(qa, { recursive: true })
  const musicFile = join(assets, 'music.wav')
  const music = decodeWav(await readFile(musicFile))
  const stems = Object.fromEntries(await Promise.all(STEMS.map(async name => [name, decodeWav(await readFile(join(assets, 'stems', `${name}.wav`)))])))
  const rate = music.rate
  const frames = music.channels[0].length

  const sum = [0, 1].map(c => Float32Array.from(music.channels[c], (_, i) => STEMS.reduce((s, name) => s + stems[name].channels[c][i], 0)))
  const report = {
    music: {
      rate, frames, seconds: frames / rate, channels: music.channels.length,
      stemFrames: Object.fromEntries(STEMS.map(name => [name, stems[name].channels[0].length])),
      loudness: { integratedLufs: mastered.integrated, truePeakDbtp: mastered.truePeak, rangeLu: mastered.range, masterGainDb: round(mastered.gain, 2), limiterCeilingDbfs: round(mastered.ceiling, 2) },
      ...stats(music.channels),
      astats: await astats(musicFile),
      lastTenMsDbfs: round(rms(slice(music.channels, rate, 29.99, 30)), 1),
      masterLagSamples: [4, 16, 24, 26, 29].map(at => lag(sum[0], music.channels[0], rate, at)),
    },
  }

  report.sections = []
  for (const { name, from, to } of sections) {
    const start = (from - 1) * tempo.bar
    const end = to * tempo.bar
    const part = slice(music.channels, rate, start, end)
    report.sections.push({ name, start, end, lufs: (await loudness(musicFile, { start, duration: end - start })).integrated, rmsDbfs: round(rms(part), 1), correlation: stats(part).correlation })
  }
  report.stems = {}
  for (const name of STEMS) {
    const file = join(assets, 'stems', `${name}.wav`)
    report.stems[name] = { lufs: (await loudness(file)).integrated, chorusLufs: (await loudness(file, { start: 16, duration: 8 })).integrated, ...stats(stems[name].channels) }
  }

  const drumsOnset = onsetFinder(stems.drums.channels, rate)
  const musicOnset = onsetFinder(music.channels, rate)
  const downbeats = [...Array.from({ length: tempo.bars }, (_, i) => i * tempo.bar), 29]
  report.onsets = downbeats.map(at => ({ at, drumsMs: drumsOnset(at), musicMs: musicOnset(at) }))
  const grooveBeats = Array.from({ length: 40 }, (_, i) => 4 + i * tempo.beat) // bars 3–12
  report.grooveBeatsMaxDeviationMs = Math.max(...grooveBeats.flatMap(at => [Math.abs(drumsOnset(at)), Math.abs(musicOnset(at))]))

  report.sfx = { preset: sfx.preset, tonetteTapHz: sfx.tap, setGainDb: round(sfxGain, 2), files: [] }
  for (const file of (await readdir(join(assets, 'sfx'))).filter(name => name.endsWith('.wav')).sort()) {
    const path = join(assets, 'sfx', file)
    const { channels } = decodeWav(await readFile(path))
    const name = file.replace(/\.wav$/, '')
    const info = sfx.sounds[name]
    const loudest = Array.from({ length: Math.floor(channels[0].length / 480) }, (_, i) => rms(slice(channels, rate, i / 100, (i + 1) / 100)))
    report.sfx.files.push({
      file, seconds: round(channels[0].length / rate, 3), samplePeakDbfs: stats(channels).samplePeakDbfs,
      truePeakDbtp: (await loudness(path)).truePeak, loudestAt: round(loudest.indexOf(Math.max(...loudest)) / 100, 2),
      tailDbfs: round(rms(slice(channels, rate, channels[0].length / rate - 0.005, channels[0].length / rate)), 1),
      ...(info?.pitch && { first: noteOf(info.pitch), notes: info.notes, interval: info.interval }),
    })
  }

  report.voice = []
  for (const [file, info] of Object.entries(voice)) {
    const path = join(assets, 'voice', `${file}.wav`)
    const { channels } = decodeWav(await readFile(path))
    report.voice.push({ file: `${file}.wav`, ...info, gain: round(info.gain, 2), seconds: round(channels[0].length / rate, 3), ...(await loudness(path)) })
  }

  await images(assets, qa)
  await writeFile(join(qa, 'report.json'), JSON.stringify(report, null, 2) + '\n')
  await writeFile(join(qa, 'report.md'), markdown(report))
  console.log(markdown(report))
}

function table(head, rows) {
  return [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map(row => `| ${row.join(' | ')} |`)].join('\n')
}

function markdown({ music, sections, stems, onsets, grooveBeatsMaxDeviationMs, sfx, voice }) {
  return `# Audio QA report

Generated by \`npm run build\`. Images: \`waveform.png\` (rows: music, drums, bass, chords, lead; grid = 1 bar) and \`spectrogram.png\`.

## Music (\`music.wav\`)

${table(['Measure', 'Value'], [
    ['Format', `${music.rate} Hz, ${music.channels} ch, ${music.frames} frames = ${music.seconds} s`],
    ['Stem frames', Object.entries(music.stemFrames).map(([k, v]) => `${k} ${v}`).join(', ')],
    ['Integrated loudness', `${music.loudness.integratedLufs} LUFS`],
    ['True peak', `${music.loudness.truePeakDbtp} dBTP`],
    ['Sample peak', `${music.samplePeakDbfs} dBFS`],
    ['Clipped samples (|x| ≥ 0.9999)', music.clippedSamples],
    ['Loudness range', `${music.loudness.rangeLu} LU`],
    ['DC offset (L, R)', music.dcOffset.join(', ')],
    ['ffmpeg astats (overall)', `DC offset ${music.astats.dcOffset}, peak ${music.astats.peakDb} dBFS, flat factor ${music.astats.flatFactor}, peak count ${music.astats.peakCount}`],
    ['Stereo correlation', music.correlation],
    ['Level of the last 10 ms', `${music.lastTenMsDbfs} dBFS`],
    ['Master vs. stem-sum lag at 4 / 16 / 24 / 26 / 29 s', `${music.masterLagSamples.join(' / ')} samples`],
    ['Mastering', `gain ${music.loudness.masterGainDb} dB, limiter ceiling ${music.loudness.limiterCeilingDbfs} dBFS`],
  ])}

## Energy by section

${table(['Section', 'Time (s)', 'LUFS', 'RMS (dBFS)', 'Correlation'], sections.map(s => [s.name, `${s.start}–${s.end}`, s.lufs, s.rmsDbfs, s.correlation]))}

## Stems

${table(['Stem', 'LUFS (30 s)', 'LUFS (chorus 16–24 s)', 'Sample peak', 'Correlation'], Object.entries(stems).map(([name, s]) => [name, s.lufs, s.chorusLufs, s.samplePeakDbfs, s.correlation]))}

## Grid alignment (onset minus grid time, ms)

${table(['Downbeat (s)', 'Drums stem', 'Music'], onsets.map(o => [o.at, o.drumsMs, o.musicMs]))}

Largest deviation over all 40 beats of bars 3–12 (drums stem and music): ${grooveBeatsMaxDeviationMs} ms.

## Sound effects (preset ${sfx.preset}; Tonette Tap ${sfx.tonetteTapHz} Hz → A4; one set gain ${sfx.setGainDb} dB)

${table(['File', 'Length (s)', 'Sample peak (dBFS)', 'True peak (dBTP)', 'Loudest 10 ms at (s)', 'Last 5 ms (dBFS)', 'First note', 'Cents off A440 ET', 'Notes'], sfx.files.map(f =>
    [f.file, f.seconds, f.samplePeakDbfs, f.truePeakDbtp, f.loudestAt, f.tailDbfs, f.first?.note ?? '–', f.first?.cents ?? '–', f.notes ? `${f.notes} × ${f.interval} st` : '–']))}

## Voice

${table(['File', 'Text', 'Source', 'Length (s)', 'LUFS', 'True peak (dBTP)'], voice.map(v => [v.file, v.text, v.source, v.seconds, v.integrated, v.truePeak]))}
`
}
