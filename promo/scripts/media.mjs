// Writes the gameplay shots, tap bursts and sound cues into index.html, between the media markers.
//   clips.json        -> one <video> per shot, from the folder in its "dir" field
//   <dir>/events.json -> the trim of every shot with a "sync", and a burst for every tap in frame
//   cues.json         -> one <audio> per cue; files are under assets/audio/ and missing ones are skipped.
//                        A cue with a "duck" dips to that share of its volume under every voice cue
// Run from promo/: `npm run media` (the preview, check and render scripts run it first).
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const FPS = 30
const FILM = 30
const START = '<!-- media:start -->'
const END = '<!-- media:end -->'
const BURST = 0.4
const PRESS = 0.1 // The burst's gold dot shows this long before the tap, then its ring opens on the tap.
const COVERED = 0.4 // Taps this soon after a cut sit under the transition, so they get no burst.

const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const round = (n) => Math.round(n * 10000) / 10000
const toFrame = (t) => round(Math.round(t * FPS) / FPS)
const slug = (file) => file.replace(/\.[a-z0-9]+$/i, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase()

function length(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])
  return Number(out.toString())
}

// Studio lane per item: the lowest lane where it overlaps nothing. Items must be sorted by start.
function lanes(items, base) {
  const ends = []
  return items.map(({ start, end }) => {
    let lane = ends.findIndex((e) => e <= start + 1e-6)
    if (lane < 0) lane = ends.length
    ends[lane] = end
    return base + lane
  })
}

// Where the shot starts inside its clip. "sync" puts the nth event of a type (or label) on a film time.
function trim(shot, events) {
  const { sync } = shot
  if (!sync) return shot.in ?? 0
  const matches = events.filter((e) => e.type === sync.event || e.label === sync.event)
  const event = matches[(sync.nth ?? 1) - 1]
  if (event) return toFrame(Math.max(0, event.t - (sync.at - shot.start)))
  console.warn(`! ${shot.clip}: no "${sync.event}" event to sync, so the shot starts at 0`)
  return 0
}

function resolveShots({ dir, shots }, events) {
  return shots.map((shot) => {
    const clipEvents = events[shot.clip]?.events ?? []
    const start = trim(shot, clipEvents)
    const file = `${dir}/${shot.clip}.mp4`
    if (!existsSync(file)) throw new Error(`Missing clip: ${file}`)
    if (start + shot.duration > length(file) + 0.001) console.warn(`! ${shot.clip}: the clip ends before the shot does`)
    const film = clipEvents
      .map((e) => ({ ...e, film: round(shot.start + e.t - start) }))
      .filter((e) => e.film >= shot.start && e.film < shot.start + shot.duration)
    return { ...shot, id: shot.id ?? shot.clip, file, in: start, end: shot.start + shot.duration, events: film }
  })
}

function shotTag(shot, z, lane) {
  const bursts = shot.events
    .filter((e) => (e.type === 'tap' || e.type === 'pad') && Number.isFinite(e.x) && e.film >= shot.start + COVERED)
    .map((e, n) => `            <i id="tap-${shot.id}-${n + 1}" class="burst px clip" data-start="${round(e.film - PRESS)}" data-duration="${BURST}" data-track-index="2" style="left: ${e.x}px; top: ${e.y}px"></i>`)
  return [
    `        <div id="shot-${shot.id}" class="shot" style="z-index: ${z}">`,
    `          <div class="camera" data-camera='${JSON.stringify(shot.camera)}'>`,
    `            <video id="${shot.id}" class="clip" src="${shot.file}" data-start="${shot.start}" data-duration="${shot.duration}" data-media-start="${shot.in}" data-track-index="${lane}" muted playsinline></video>`,
    ...bursts,
    '          </div>',
    '        </div>',
  ].join('\n')
}

// The volume lane of a ducked cue. It is down just before each voice starts and back up just after it ends.
function duckLane(cue, voices) {
  const points = voices.flatMap(({ start, end }) => [
    { t: start - 0.12, v: 1 }, { t: start - 0.02, v: cue.duck }, { t: end - 0.05, v: cue.duck }, { t: end + 0.2, v: 1 },
  ]).map(({ t, v }) => ({ t: round(t - cue.start), v }))
  return ` data-automation='${JSON.stringify({ version: 1, lanes: [{ target: 'volume', points: [{ t: 0, v: 1 }, ...points] }] })}'`
}

function cueTags(cues) {
  const missing = cues.filter((cue) => !existsSync(`assets/audio/${cue.file}`))
  if (missing.length) console.warn(`! ${missing.length} cue(s) skipped, audio missing: ${[...new Set(missing.map((c) => c.file))].join(', ')}`)
  const found = cues
    .filter((cue) => !missing.includes(cue))
    .map((cue) => ({ ...cue, start: cue.t, end: Math.min(FILM, cue.t + length(`assets/audio/${cue.file}`)) }))
    .sort((a, b) => a.start - b.start)
  const lane = lanes(found, 10)
  const voices = found.filter((cue) => cue.file.startsWith('voice/'))
  return found.map((cue, i) =>
    `        <audio id="cue-${String(i + 1).padStart(2, '0')}-${slug(cue.file)}" src="assets/audio/${cue.file}" data-start="${cue.start}" data-duration="${round(cue.end - cue.start)}" data-volume="${cue.gain ?? 1}" data-track-index="${lane[i]}"${cue.duck ? duckLane(cue, voices) : ''}></audio>`)
}

const config = read('clips.json')
const eventsFile = `${config.dir}/events.json`
if (!existsSync(eventsFile)) console.warn(`! ${eventsFile} is missing: no sync and no tap bursts`)
const shots = resolveShots(config, existsSync(eventsFile) ? read(eventsFile) : {})
const lane = lanes(shots, 0)
const audio = cueTags(read('cues.json'))

const block = [...shots.map((shot, i) => shotTag(shot, i + 1, lane[i])), ...audio].join('\n')
const [head, rest] = readFileSync('index.html', 'utf8').split(START)
const [, tail] = rest.split(END)
writeFileSync('index.html', `${head}${START}\n${block}\n        ${END}${tail}`)

console.log(`clips from ${config.dir}; events in film time (use these to time cues.json):`)
for (const shot of shots) {
  const list = shot.events.map((e) => `${e.type} "${e.label}" @ ${e.film}`)
  console.log(`  ${shot.id.padEnd(18)} in ${String(shot.in).padEnd(7)} ${list.join(', ')}`)
}
console.log(`index.html: ${shots.length} shots, ${audio.length} sound cues`)
