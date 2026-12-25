import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Kreol, MixedText } from '../pronunciation'
import { hasSpeech, isCapturing, playSpeech, stopSpeech, subscribeToCapture, suspendSpeechForCapture } from '../speech'
import { useWordInterrupt } from './useWordInterrupt'
import './practice.css'

type PracticeProps = { text: string; meaning?: string; onPractised?: () => void }

// A phrasebook can have many replay buttons but only one active sound.
let silence: (() => void) | undefined

function useDismiss(dispose: () => void) {
  useEffect(() => {
    function hide() {
      if (document.hidden) dispose()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', dispose)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', dispose)
      dispose()
    }
  }, [dispose])
}

function Reference({ text, compact = false }: { text: string; compact?: boolean }) {
  const capturing = useSyncExternalStore(subscribeToCapture, isCapturing, isCapturing)
  const [failed, setFailed] = useState(false)
  const [missingIcon, setMissingIcon] = useState(false)
  const stop = useCallback(() => {
    if (silence !== stop) return
    silence = undefined
    stopSpeech()
  }, [])
  useDismiss(stop)

  async function listen() {
    silence?.()
    silence = stop
    setFailed(false)
    try {
      await playSpeech(text)
    } catch {
      if (silence === stop) setFailed(true)
    }
  }

  const label = failed ? 'Retry synthetic example' : 'Listen to the synthetic example'
  return <button type="button" className="krl-key" onClick={listen} disabled={capturing}
    aria-label={`${label}: ${text}`} title={label}>
    {!failed && !missingIcon && <img src="/hud/sound.png" alt="" onError={() => setMissingIcon(true)} />}
    {failed ? 'Retry' : (!compact || missingIcon) && 'Listen'}
  </button>
}

export function ListenButton({ text }: { text: string }) {
  return hasSpeech(text) ? <Reference key={text} text={text} compact /> : null
}

function stopTracks(stream: MediaStream) {
  for (const track of stream.getTracks()) track.stop()
}

function microphoneError(error: unknown) {
  if (error instanceof DOMException && error.name === 'NotAllowedError') {
    return 'Allow microphone access in site settings, or practise aloud without recording.'
  }
  return 'Could not record. Check your microphone or practise aloud.'
}

type Phase = 'ready' | 'asking' | 'recording' | 'review' | 'playing' | 'heard' | 'reflect' | 'done'

function Practice({ text, meaning, onPractised }: PracticeProps) {
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState<Phase>('ready')
  const [error, setError] = useState('')
  const recorder = useRef<MediaRecorder | null>(null)
  const resumeSpeech = useRef<(() => void) | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const attempt = useRef(0)
  const available = hasSpeech(text)

  const finish = useCallback(() => {
    window.clearTimeout(timer.current)
    const mic = recorder.current
    if (mic) {
      if (mic.state !== 'inactive') mic.stop()
      stopTracks(mic.stream)
    }
    resumeSpeech.current?.()
    resumeSpeech.current = null
  }, [])

  const pause = useCallback(() => {
    silence = undefined
    audio.current?.pause()
    setPhase('review')
  }, [])

  useWordInterrupt(phase === 'playing', pause)

  const clear = useCallback(() => {
    // Permission may arrive after Cancel, a phrase change or a tab switch.
    attempt.current++
    finish()
    recorder.current = null
    if (audio.current) {
      audio.current.pause()
      URL.revokeObjectURL(audio.current.src)
      audio.current = null
    }
    if (silence === pause) silence = undefined
    setError('')
    setPhase('ready')
  }, [finish, pause])
  useDismiss(clear)

  function fail(message: string) {
    clear()
    setError(message)
  }

  async function record() {
    silence?.()
    clear()
    if (!window.isSecureContext) return fail('Recording needs HTTPS. You can still practise aloud.')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return fail('This browser cannot record. Try saying the phrase aloud.')
    }
    const id = attempt.current
    resumeSpeech.current = suspendSpeechForCapture()
    setPhase('asking')
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (attempt.current !== id) return stopTracks(stream)
      const mic = new MediaRecorder(stream)
      recorder.current = mic
      const chunks: Blob[] = []
      mic.ondataavailable = event => {
        if (event.data.size) chunks.push(event.data)
      }
      mic.onerror = () => {
        if (attempt.current === id) fail('Recording stopped. Check your microphone and retry.')
      }
      mic.onstop = () => {
        if (attempt.current !== id) return
        finish()
        recorder.current = null
        if (!chunks.length) return fail('No recording. Try again and speak a little longer.')
        const clip = new Blob(chunks, { type: chunks[0].type })
        audio.current = new Audio(URL.createObjectURL(clip))
        setPhase('review')
      }
      mic.start()
      timer.current = window.setTimeout(finish, 30000)
      setPhase('recording')
    } catch (cause) {
      if (stream) stopTracks(stream)
      if (attempt.current === id) fail(microphoneError(cause))
    }
  }

  function replay() {
    const player = audio.current
    if (!player) return
    silence?.()
    stopSpeech()
    silence = pause
    player.currentTime = 0
    player.onended = () => {
      if (silence !== pause || audio.current !== player) return
      silence = undefined
      setPhase('heard')
    }
    player.onerror = () => {
      if (audio.current === player) fail('Could not play your voice. Try recording again.')
    }
    setPhase('playing')
    void player.play().catch(() => {
      if (silence === pause && audio.current === player) fail('Playback failed. Try recording again.')
    })
  }

  function close() {
    silence?.()
    clear()
    setOpen(false)
  }

  function confirmPractice() {
    close()
    setPhase('done')
    onPractised?.()
  }

  const capturing = phase === 'asking' || phase === 'recording'
  const reviewing = phase === 'review' || phase === 'playing' || phase === 'heard' || phase === 'reflect'

  return <div className={`krl-practice${open ? ' krl-open' : ''}`} role="group" aria-label="Speaking practice">
    {open && <div className="krl-prompt">
      {text && <strong lang="mfe"><Kreol text={text} /></strong>}
      {meaning && <span><MixedText text={meaning} /></span>}
    </div>}
    {open && <div role="status" className="krl-hint">
      {error || (phase === 'ready' && 'Say it aloud. Audio stays on this device.')}
      {phase === 'asking' && 'Allow microphone access to start.'}
      {phase === 'recording' && <b>● Recording · Say the phrase now.</b>}
      {phase === 'review' && (available ? 'Compare your voice with the synthetic example.' : 'Play your voice back.')}
      {phase === 'playing' && 'Listen to the rhythm of the whole phrase.'}
      {phase === 'heard' && 'Did you say each word clearly?'}
      {phase === 'reflect' && 'Say it slowly, then say the whole phrase together. Tap Retry to record again.'}
    </div>}
    <div className="krl-row">
      {available && !capturing && <Reference text={text} />}
      {!open && <button type="button" className="krl-key krl-main" onClick={() => { clear(); setOpen(true) }}>
        <svg width="16" height="18" viewBox="0 0 16 18" fill="currentColor" aria-hidden="true">
          <path d="M6 0h4v2h2v7h-2v2H6V9H4V2h2zM0 7h2v4h2v2h8v-2h2V7h2v5h-2v2h-2v1H9v1h3v2H4v-2h3v-1H4v-1H2v-2H0z" />
        </svg>
        {phase === 'done' ? 'Speak again' : 'Speak'}
      </button>}
      {open && phase === 'ready' && <button type="button" className="krl-key krl-main" onClick={record}>Record</button>}
      {phase === 'recording' && <button type="button" className="krl-key krl-stop" onClick={finish}>■ Stop</button>}
      {reviewing && <button type="button" className="krl-key krl-main" onClick={phase === 'playing' ? pause : replay}>
        {phase === 'playing' ? 'Stop' : 'My voice'}
      </button>}
      {open && <button type="button" className="krl-key krl-cancel" onClick={close} aria-label="Cancel speaking practice">✕</button>}
    </div>
    {reviewing && <div className="krl-row">
      <button type="button" className="krl-key" onClick={record}>Retry</button>
      {phase === 'heard' && <>
        <button type="button" className="krl-key" onClick={() => setPhase('reflect')}>Not yet</button>
        <button type="button" className="krl-key krl-gold" onClick={confirmPractice}>Yes</button>
      </>}
    </div>}
  </div>
}

export function SpeechPractice(props: PracticeProps) {
  return <Practice key={props.text} {...props} />
}
