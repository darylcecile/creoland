import { useEffect, useRef } from 'react'
import type { GameStore } from '../game/types'

// Only the intersection of a sample and the most recent input window counts.
const idleMs = 15_000

export function useActivity(store: GameStore) {
  const activity = useRef(() => {})
  useEffect(() => {
    let sampled = performance.now()
    let activeUntil = 0
    let pending = 0
    const foreground = () => !document.hidden && document.hasFocus()
    function sample(now: number) {
      pending += Math.max(0, Math.min(now, activeUntil) - sampled)
      sampled = now
    }
    function mark(event?: Event) {
      if ((event && !event.isTrusted) || !foreground()) return
      const now = performance.now()
      sample(now)
      activeUntil = now + idleMs
    }
    function flush() {
      const ms = Math.floor(pending)
      pending -= ms
      if (ms) store.dispatch({ type: 'activity', ms })
    }
    function reset() {
      sample(performance.now())
      activeUntil = 0
      flush()
    }
    activity.current = mark
    const events = new AbortController()
    const options = { capture: true, signal: events.signal }
    for (const event of ['pointerdown', 'keydown', 'input', 'wheel']) window.addEventListener(event, mark, options)
    for (const event of ['blur', 'focus', 'pagehide', 'pageshow']) window.addEventListener(event, reset, { signal: events.signal })
    document.addEventListener('visibilitychange', reset, options)
    const timer = window.setInterval(() => {
      if (!foreground()) return reset()
      sample(performance.now())
      flush()
    }, 2000)
    return () => {
      events.abort()
      clearInterval(timer)
      reset()
    }
  }, [store])
  return activity
}
