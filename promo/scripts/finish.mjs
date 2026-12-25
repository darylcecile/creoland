// Turns the HyperFrames render (out/master.mp4) into the film to post (out/creoland-promo.mp4):
// it copies the picture, brings the sound to −14 LUFS under a true-peak limiter, and checks the result against X's limits.
// `npm run render` runs it.
import { execFileSync } from 'node:child_process'
import { rmSync, statSync } from 'node:fs'
import { ffmpeg, loudness } from '../audio/ffmpeg.mjs'

const MASTER = 'out/master.mp4'
const FILM = 'out/creoland-promo.mp4'
const FPS = 30
const SECONDS = 30
const LUFS = -14
const TRUE_PEAK = -1.2
const MAX_MBPS = 20 // Highest video bitrate in any one-second window. X's web upload limit is 25 Mbps.

const probe = (...args) => execFileSync('ffprobe', ['-v', 'error', ...args, FILM]).toString()

// Repeats until the encoded film meets both targets, because AAC moves the peaks a little.
async function masterSound() {
  let gain = LUFS - (await loudness(MASTER)).integrated
  let ceiling = TRUE_PEAK - 0.5
  for (let pass = 1; pass <= 8; pass++) {
    // The limiter runs at 4× the sample rate, so it also catches the peaks between samples.
    const chain = [
      `volume=${gain.toFixed(3)}dB`, 'aresample=192000',
      `alimiter=limit=${(10 ** (ceiling / 20)).toFixed(4)}:attack=3:release=60:level=0:latency=1`, 'aresample=48000',
    ].join(',')
    await ffmpeg(['-i', MASTER, '-map', '0:v', '-map', '0:a', '-c:v', 'copy', '-af', chain, '-c:a', 'aac', '-b:a', '192k', '-t', String(SECONDS), '-movflags', '+faststart', FILM])
    const result = await loudness(FILM)
    if (Math.abs(result.integrated - LUFS) <= 0.2 && result.truePeak <= TRUE_PEAK) return result
    gain += LUFS - result.integrated
    if (result.truePeak > TRUE_PEAK) ceiling -= result.truePeak - TRUE_PEAK + 0.1
  }
  throw new Error('The sound did not reach the loudness and true-peak targets')
}

function peakMbps() {
  const sizes = probe('-select_streams', 'v', '-show_entries', 'packet=pts_time,size', '-of', 'csv=p=0')
    .trim().split('\n').map((line) => line.split(',').map(Number)).sort((a, b) => a[0] - b[0]).map(([, size]) => size)
  const windows = sizes.slice(FPS - 1).map((_, i) => sizes.slice(i, i + FPS).reduce((sum, size) => sum + size, 0))
  return (Math.max(...windows) * 8) / 1e6
}

const sound = await masterSound()
const mbps = peakMbps()
if (mbps > MAX_MBPS) throw new Error(`The video peaks at ${mbps.toFixed(1)} Mbps. Lower --max-bitrate in the render script.`)
rmSync(MASTER)

console.log(probe('-show_entries', 'stream=codec_name,profile,width,height,pix_fmt,color_space,r_frame_rate,nb_frames,sample_rate,channels,bit_rate:format=duration', '-of', 'compact=nk=0').trim())
console.log(`${FILM}: ${(statSync(FILM).size / 1e6).toFixed(1)} MB, ${sound.integrated} LUFS, ${sound.truePeak} dBTP, video peaks at ${mbps.toFixed(1)} Mbps over one second`)
