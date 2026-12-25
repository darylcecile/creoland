import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useWordInterrupt } from '../practice/useWordInterrupt'
import { Kreol } from '../pronunciation'
import { hasSpeech, playSpeech, stopSpeech } from '../speech'
import type { Icon } from './art'

export type Result = { icon: Icon; text: string; meaning: string; note: ReactNode }
export type Round = { seed: number; level: number; finish: (result: Result) => void }

export function random(seed: number) {
  let state = seed
  return (limit: number) => {
    state = (state + 0x6d2b79f5) | 0
    let n = Math.imul(state ^ state >>> 15, 1 | state)
    n ^= n + Math.imul(n ^ n >>> 7, 61 | n)
    return Math.floor(((n ^ n >>> 14) >>> 0) / 4294967296 * limit)
  }
}

export function shuffle<T>(items: readonly T[], draw: (limit: number) => number) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = draw(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

type PhraseProps = { text: string; meaning: string; segments?: readonly string[]; open?: boolean }

export function Phrase({ text, meaning, segments = [text], open = false }: PhraseProps) {
  const [show, setShow] = useState(open)
  const [failed, setFailed] = useState(false)
  const playback = useRef(0)
  const available = segments.every(hasSpeech)

  useWordInterrupt(segments.length > 1, () => { playback.current++ })

  useLayoutEffect(() => {
    setFailed(false)
    return () => {
      playback.current++
      stopSpeech()
    }
  }, [text])

  async function listen() {
    // stopSpeech resolves the previous clip, so invalidate its loop before stopping.
    const current = ++playback.current
    stopSpeech()
    setFailed(false)
    try {
      for (const segment of segments) {
        if (current !== playback.current) return
        await playSpeech(segment)
      }
    } catch {
      if (current === playback.current) setFailed(true)
    }
  }
  return <div className="isle-phrase">
    <strong lang="mfe"><Kreol text={text} /></strong>
    {show && <span>{meaning}</span>}
    {(!open || available) && <div className="isle-actions">
      {!open && <button aria-expanded={show} onClick={() => setShow(!show)}>{show ? 'Hide English' : 'Translate'}</button>}
      {available && <button onClick={listen}>Listen · synthetic</button>}
    </div>}
    {failed && <small role="status">Audio unavailable. Try reading the line aloud.</small>}
  </div>
}
