// Saves review frames from a finished render: one key moment per scene, and the middle of every transition.
// Run from promo/: `npm run stills` (reads out/preview.mp4) or `npm run stills -- out/creoland-promo.mp4`.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'

const video = process.argv[2] ?? 'out/preview.mp4'
const OUT = 'out/stills'

// Film times in seconds.
const stills = {
  'scene-1-hook': 3.6,
  'scene-2-explore': 6.5,
  'scene-3-chat': 10.6,
  'scene-4-learn-tap': 13.4,
  'scene-4-learn-type': 15.6,
  'scene-5-play-1': 16.6,
  'scene-5-play-2': 17.6,
  'scene-5-play-3': 18.6,
  'scene-5-play-4': 19.6,
  'scene-6-travel': 22.3,
  'scene-7-map': 25.3,
  'scene-8-end': 28.6,
  'transition-1-drop': 3.9334,
  'transition-2-iris': 7.8667,
  'transition-3-dissolve': 11.8667,
  'transition-4-leaves': 15.8,
  'transition-5-flag': 19.8,
  'transition-6-postcard': 23.8,
  'transition-7-rings': 25.9,
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
for (const [name, time] of Object.entries(stills)) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(time), '-i', video, '-frames:v', '1', `${OUT}/${name}.png`])
}
console.log(`${Object.keys(stills).length} stills from ${video} in ${OUT}/`)
