// The whole arrangement as data. Read in the browser (music.js) and in Node (build.mjs, README score).
// Time unit inside a bar: 12 "steps" = triplet eighths (12/8 feel). A pattern string of length n
// spreads its characters evenly over the bar, so 12 chars = triplet eighths, 24 = sextuplets, 8 = straight eighths.

export const tempo = { bpm: 120, beat: 0.5, bar: 2, steps: 12, bars: 15, duration: 30 }
export const key = 'A major'

export const sections = [
  { name: 'Hook', from: 1, to: 2, energy: 'intro: triyang + maravann, light plucks, bell hint, riser' },
  { name: 'Explore', from: 3, to: 4, energy: 'drop: full séga groove, bass, lead call' },
  { name: 'Chat', from: 5, to: 6, energy: 'groove, lead answer' },
  { name: 'Learn', from: 7, to: 8, energy: 'lift: denser plucks, sequence up, roll + riser' },
  { name: 'Play', from: 9, to: 10, energy: 'chorus: highest energy, bell counter-melody' },
  { name: 'Travel', from: 11, to: 12, energy: 'chorus continues, roll into breakdown' },
  { name: 'Map', from: 13, to: 13, energy: 'breakdown: drums out, rising arpeggio, riser + roll' },
  { name: 'End card', from: 14, to: 15, energy: 'final hit, tag, button at 29.0, silent at 30.0' },
]

// Close voicings with smooth voice leading. Bass roots sit in octave 2.
export const chordTones = {
  A: { root: 'A2', fifth: 'E3', voicing: ['C#4', 'E4', 'A4'] },
  E: { root: 'E2', fifth: 'B2', voicing: ['B3', 'E4', 'G#4'] },
  D: { root: 'D2', fifth: 'A2', voicing: ['D4', 'F#4', 'A4'] },
  'F#m': { root: 'F#2', fifth: 'C#3', voicing: ['C#4', 'F#4', 'A4'] },
}

// Séga groove. ravann: O open boom, B boom, b soft boom, S/s hard/soft slap on the rim.
// maravann: M accent, a push (3rd triplet), m soft. triyang: T open ring, t muted. kick: K, k soft.
const groove = { kick: 'K.....K.....', ravann: 'O.sbO.B.sbOs', maravann: 'MmaMmaMmaMma', triyang: '.Tt.Tt.Tt.Tt' }
const chorus = { ...groove, kick: 'K...k.K...k.' }
const roll = 'B...s.b.O...B...s.ssSSSS'
const bounce = 'R-OF-OR-OF-O' // bass: R root, O octave, F fifth, '-' holds, '.' rests

// comp (plucky chords): o soft pluck, x pluck, X long stab, P pad held to the next event.
// lead/bell/arp: NOTE:steps tokens, '-' is a rest. double: the lead is doubled an octave lower (chorus).
// dynamic: scales every note in the bar (default 1). drums.level: extra scale for maravann + triyang only.
export const bars = [
  { section: 'Hook', chords: 'A', comp: '..x..x..x..x',
    drums: { ravann: 'O...........', maravann: groove.maravann, triyang: groove.triyang, level: 0.75 } },
  { section: 'Hook', chords: 'A E', comp: '..x..x..x..x', bell: 'A5:3 C#6:3 E6:6',
    drums: { ravann: 'b........bsS', maravann: groove.maravann, triyang: groove.triyang, level: 0.8 } },
  { section: 'Explore', chords: 'A', comp: '..x..x..x..x', bass: bounce, drums: groove, dynamic: 0.8,
    lead: 'A4:2 C#5:1 E5:2 C#5:1 F#5:2 E5:1 C#5:3' },
  { section: 'Explore', chords: 'E', comp: '..x..x..x..x', bass: bounce, drums: groove, dynamic: 0.8,
    lead: 'B4:2 C#5:1 B4:2 G#4:1 E4:5 -:1' },
  { section: 'Chat', chords: 'A', comp: '..x..x..x..x', bass: bounce, drums: groove, dynamic: 0.8,
    lead: 'A4:2 C#5:1 E5:2 C#5:1 F#5:2 E5:1 C#5:3' },
  { section: 'Chat', chords: 'E A', comp: '..x..x..x..x', bass: bounce, drums: groove, dynamic: 0.8,
    lead: 'B4:2 C#5:1 B4:2 G#4:1 A4:6' },
  { section: 'Learn', chords: 'D', comp: '.xx.xx.xx.xx', bass: bounce, drums: groove, dynamic: 0.9,
    lead: 'D5:2 F#5:1 A5:2 F#5:1 B5:2 A5:1 F#5:3' },
  { section: 'Learn', chords: 'E', comp: '.xx.xx.xx.xx', bass: bounce, drums: { ...groove, ravann: roll }, dynamic: 0.9,
    lead: 'E5:2 F#5:1 G#5:2 A5:1 B5:3 -:2 E5:1' },
  { section: 'Play', chords: 'A E', comp: '.xx.xx.xx.xx', bass: bounce, drums: chorus, double: true,
    lead: 'A5:2 A5:1 C#6:2 A5:1 B5:2 G#5:1 E5:3', bell: 'C#6:9 G#6:1 F#6:1 E6:1' },
  { section: 'Play', chords: 'F#m D', comp: '.xx.xx.xx.xx', bass: bounce, drums: chorus, double: true,
    lead: 'F#5:2 F#5:1 A5:2 F#5:1 F#5:2 E5:1 D5:2 E5:1', bell: 'A5:9 F#6:1 E6:1 D6:1' },
  { section: 'Travel', chords: 'A E', comp: '.xx.xx.xx.xx', bass: bounce, drums: chorus, double: true,
    lead: 'A5:2 A5:1 C#6:2 A5:1 B5:2 G#5:1 E5:3', bell: 'C#6:9 G#6:1 F#6:1 E6:1' },
  { section: 'Travel', chords: 'D E', comp: '.xx.xx.xx.xx', bass: bounce, drums: { ...chorus, ravann: roll }, double: true,
    lead: 'F#5:2 A5:1 D6:2 C#6:1 B5:6', bell: 'A5:9 E6:1 G#6:1 B6:1' },
  { section: 'Map', chords: 'D E', comp: 'P.....P.....', bass: 'R-----R-----',
    drums: { kick: 'K...........', ravann: 'O.................ssSSSS' },
    arp: 'F#4:1.5 A4:1.5 D5:1.5 F#5:1.5 G#5:1.5 B5:1.5 E6:1.5 G#6:1.5' },
  { section: 'End card', chords: 'A', comp: 'X.......o..o', bass: 'R-----R-OF-O',
    drums: { kick: 'K...........', ravann: 'O.....b.s.b.', maravann: '......MmaMma', triyang: 'T......Tt.Tt', level: 0.6 },
    lead: 'A5:6 A4:2 C#5:1 E5:2 C#5:1', bell: 'A6:12' },
  { section: 'End card', chords: 'E A', comp: '..o..oX.....', bass: 'R-OF-OR-....',
    drums: { kick: '......K.....', ravann: 'b.....O.....', maravann: 'MmaMma......', triyang: '.Tt.TtT.....', level: 0.45 },
    lead: '-:5 E5:1 A5:2 -:4', bell: '-:6 A6:6' },
]

// Transitions, in seconds. Risers end exactly on the downbeat they lead into.
export const crashes = [{ at: 4, level: 0.8 }, { at: 16, level: 1 }, { at: 20, level: 0.6 }, { at: 24, level: 0.9 },
  { at: 26, level: 1 }, { at: 29, level: 0.5, length: 0.6 }]
export const risers = [{ from: 3, to: 4 }, { from: 15, to: 16 }, { from: 25, to: 26 }]
export const downsweeps = [{ at: 24, length: 0.9 }]
export const fadeOut = { from: 29.5, to: 30 }
// Where the ravann patterns above play their pickup (bar 2) and rolls (bars 8, 12, 13), for music.json.
export const rolls = [{ start: 3.5, end: 4 }, { start: 15.5, end: 16 }, { start: 23.5, end: 24 }, { start: 25.5, end: 26 }]

export const hits = [
  { at: 0, label: 'ravann call (lapel) opens the hook' },
  { at: 2, label: 'bell hint A5 (headline word 1)' },
  { at: 2.5, label: 'bell hint C#6 (headline word 2)' },
  { at: 3, label: 'bell hint E6 (headline word 3), riser starts' },
  { at: 4, label: 'drop' },
  { at: 16, label: 'chorus lift' },
  { at: 20, label: 'chorus, second half' },
  { at: 24, label: 'breakdown impact, drums drop' },
  { at: 26, label: 'final hit' },
  { at: 29, label: 'button' },
]

const names = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }

export function midi(note) {
  const [, name, octave] = note.match(/^([A-G]#?)(-?\d)$/) ?? []
  if (name === undefined) throw new Error(`Bad note ${note}`)
  return 12 * (Number(octave) + 1) + names[name]
}

export const hz = note => 440 * 2 ** ((midi(note) - 69) / 12)
export const timeOf = (bar, step) => (bar - 1) * tempo.bar + step * tempo.bar / tempo.steps

// 'A4:2 -:1' → [{ note: 'A4', step: 0, steps: 2 }], checking that the bar adds up to 12 steps.
export function notesOf(line, bar) {
  let step = 0
  const notes = []
  for (const token of line.split(/\s+/).filter(Boolean)) {
    const [note, length] = token.split(':')
    const steps = Number(length)
    if (!(steps > 0)) throw new Error(`Bar ${bar}: bad token ${token}`)
    if (note !== '-') notes.push({ note, step, steps })
    step += steps
  }
  if (Math.abs(step - tempo.steps) > 1e-9) throw new Error(`Bar ${bar}: ${line} has ${step} steps, not 12`)
  return notes
}

// Every non-'.' character of a pattern string, with its position in steps.
export function eventsOf(pattern = '') {
  const size = tempo.steps / pattern.length
  return [...pattern].flatMap((char, i) => char === '.' ? [] : [{ char, step: i * size }])
}

export function chordAt(bar, step) {
  const names = bars[bar - 1].chords.split(' ')
  return names[Math.floor(step / (tempo.steps / names.length))]
}
