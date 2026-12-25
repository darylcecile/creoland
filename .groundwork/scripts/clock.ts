import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { mock } from 'bun:test'
import type { GameStore } from '../../src/game/types'

// Mount the production effect once, with a monotonic clock and no real timers.
let now = 0, total = 0, focused = true
let tick!: () => void, unmount!: () => void
const page = Object.assign(new EventTarget(), { hidden: false, hasFocus: () => focused })
const view = Object.assign(new EventTarget(), {
  setInterval(fn: () => void) { tick = fn; return 1 },
  clearInterval() {},
})
Object.assign(globalThis, { window: view, document: page })
Object.defineProperty(performance, 'now', { value: () => now })
mock.module('react', () => ({
  useRef: (current: unknown) => ({ current }),
  useEffect(effect: () => () => void) { unmount = effect() },
}))
const { useActivity } = await import('../../src/ui/activity')
const movement = useActivity({
  dispatch(action) {
    assert.equal(action.type, 'activity')
    if (action.type === 'activity') total += action.ms
  },
} as GameStore)

const samples: { label: string; now: number; expected: number; total: number }[] = []
function sample(label: string, elapsed: number, expected: number) {
  now += elapsed
  tick()
  samples.push({ label, now, expected, total })
}
sample('No input', 4000, 0)
movement.current()
sample('Foreground movement', 2000, 2000)
sample('Delayed sample crosses 15 s idle cutoff', 18000, 15000)
sample('Still idle', 2000, 15000)
movement.current()
now += 750
focused = false
view.dispatchEvent(new Event('blur'))
movement.current()
sample('Blur flushes only the preceding 750 ms', 4000, 15750)
focused = true
view.dispatchEvent(new Event('focus'))
sample('Focus without input', 2000, 15750)
movement.current()
now += 500
page.hidden = true
page.dispatchEvent(new Event('visibilitychange'))
movement.current()
sample('Hidden with focus', 6000, 16250)
page.hidden = false
page.dispatchEvent(new Event('visibilitychange'))
sample('Visible without input', 2000, 16250)
movement.current()
sample('Movement resumes', 2000, 18250)
unmount()

const dir = process.env.GROUNDWORK_EVIDENCE_DIR!
await mkdir(dir, { recursive: true })
await writeFile(join(dir, 'clock.json'), JSON.stringify(samples, null, 2))
for (const { label, total, expected } of samples) assert.equal(total, expected, label)
