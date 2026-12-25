import index from './speech-index.json'

const clips = new Map(Object.entries<string>(index))
let cancel: (() => void) | undefined
const captureListeners = new Set<() => void>()
let captures = 0

export function isCapturing() {
  return captures > 0
}

export function subscribeToCapture(listener: () => void) {
  captureListeners.add(listener)
  return () => { captureListeners.delete(listener) }
}

// Hold playback from the permission request until the microphone is released.
export function suspendSpeechForCapture() {
  captures++
  stopSpeech()
  captureListeners.forEach(listener => listener())
  return () => {
    captures--
    captureListeners.forEach(listener => listener())
  }
}

function key(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}'-]+/gu, ' ').trim()
}

export function hasSpeech(text: string): boolean {
  return clips.has(key(text))
}

export function stopSpeech(): void {
  cancel?.()
}

export async function playSpeech(text: string): Promise<void> {
  if (isCapturing()) return
  stopSpeech()
  const path = clips.get(key(text))
  if (!path || typeof Audio === 'undefined') return

  const audio = new Audio(import.meta.env.BASE_URL + path)
  await new Promise<void>((resolve, reject) => {
    function finish(error?: Error) {
      if (cancel !== finish) return
      cancel = undefined
      audio.onended = audio.onerror = null
      audio.pause()
      if (error) reject(error)
      else resolve()
    }

    cancel = finish
    audio.onended = () => finish()
    audio.onerror = () => finish(new Error(`Could not play ${path}`))
    audio.play().catch(finish)
  })
}
