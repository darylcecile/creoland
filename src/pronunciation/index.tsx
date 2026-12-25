import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react'
import { hasSpeech, isCapturing, playSpeech, stopSpeech, subscribeToCapture } from '../speech'
import { meaningFor, WordMeaning } from './WordMeaning'
import { segments, wordPattern } from './segments'
import './pronunciation.css'

type TextProps = { text: string }

// Capture the shared tokens so split also keeps every separator in place.
const wordSplitter = new RegExp(`(${wordPattern.source})`, wordPattern.flags)

function SpeechButton({ text, disabled, sentence = false, meaning }: TextProps & { disabled: boolean; sentence?: boolean; meaning?: string }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [state, setState] = useState<'idle' | 'playing' | 'failed'>('idle')
  const playback = useRef<Promise<void> | null>(null)

  useEffect(() => () => {
    if (playback.current) stopSpeech()
    playback.current = null
  }, [])

  async function listen(event: MouseEvent<HTMLButtonElement>) {
    if (meaning) setAnchor(anchor ? null : event.currentTarget)
    const clip = playSpeech(text)
    playback.current = clip
    setState('playing')
    let result: 'idle' | 'failed' = 'idle'
    try {
      await clip
    } catch {
      result = 'failed'
    }
    if (playback.current !== clip) return
    playback.current = null
    setState(result)
  }

  const label = state === 'failed' ? 'Retry pronunciation' : 'Listen to'
  const className = sentence ? 'reply-listen' : 'kreol-word'
  return <>
    <button type="button" className={`${className} is-${state}`} disabled={disabled}
      aria-label={`${label} ${sentence ? 'sentence: ' : ''}${text}`} onClick={listen}
      aria-description={anchor ? undefined : meaning} aria-describedby={anchor ? 'word-meaning' : undefined}>{!sentence && text}</button>
    {anchor && meaning && <WordMeaning anchor={anchor} meaning={meaning} dismiss={setAnchor} />}
  </>
}

export function Kreol({ text }: TextProps) {
  const capturing = useSyncExternalStore(subscribeToCapture, isCapturing, isCapturing)
  const parts = text.split(wordSplitter)
  return <span key={text} lang="mfe" className="kreol-text">{parts.map((part, i) =>
    i % 2 && hasSpeech(part) ? <SpeechButton key={i} text={part} disabled={capturing}
      meaning={meaningFor(part, parts[i + 2], parts[i - 2])} /> : part
  )}</span>
}

export function MixedText({ text }: TextProps) {
  return <>{segments(text).map((part, i) => part.kreol ? <Kreol key={i} text={part.text} /> : part.text)}</>
}

type ReplyProps = TextProps & { className: string; onChoose: () => void }

export function ReplyChoice({ text, className, onChoose }: ReplyProps) {
  const capturing = useSyncExternalStore(subscribeToCapture, isCapturing, isCapturing)
  return <div className={`${className} reply-choice`}>
    {hasSpeech(text) && <SpeechButton sentence text={text} disabled={capturing} />}
    <Kreol text={text} />
    <button type="button" className="reply-choose" aria-label={`Choose ${text}`} onClick={onChoose} />
  </div>
}

export function PronunciationHint() {
  return <small className="pronunciation-hint">Tap a word or row to listen. ✓ to answer.</small>
}
