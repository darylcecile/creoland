import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

export async function ffmpeg(args) {
  const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', '-y', ...args], { maxBuffer: 64 << 20 })
  return stderr
}

// EBU R128 integrated loudness, loudness range and true peak of a file (or a slice of it).
export async function loudness(file, { start, duration } = {}) {
  const slice = start === undefined ? [] : ['-ss', String(start), '-t', String(duration)]
  const log = await ffmpeg([...slice, '-i', file, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'])
  const last = pattern => Number([...log.matchAll(pattern)].at(-1)?.[1])
  return { integrated: last(/I:\s+(-?[\d.]+) LUFS/g), range: last(/LRA:\s+(-?[\d.]+) LU/g), truePeak: last(/Peak:\s+(-?[\d.]+|-inf) dBFS/g) }
}
