import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Kreol } from '../pronunciation'
import { Sprite } from './art'
import { Phrase, random, shuffle, type Round } from './round'
import { replies, segaPrompt } from './speech'

const pads = ['ravann', 'maravann', 'triyang'] as const
type Pad = typeof pads[number]
const sound = { ravann: 'Boom', maravann: 'Sha', triyang: 'Ting' }
const names = { ravann: 'frame drum', maravann: 'box rattle', triyang: 'triangle' }

function strike(audio: AudioContext, pad: Pad) {
  const start = audio.currentTime
  const volume = audio.createGain()
  volume.connect(audio.destination)
  const duration = pad === 'triyang' ? 0.44 : 0.22
  volume.gain.setValueAtTime(0.18, start)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  if (pad === 'maravann') {
    const noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.sin(i / 160)
    const shaker = audio.createBufferSource()
    shaker.buffer = noise
    shaker.connect(volume)
    shaker.start()
    return
  }
  const frequencies = pad === 'ravann' ? [210] : [1470, 2310, 3640]
  for (const frequency of frequencies) {
    const tone = audio.createOscillator()
    tone.frequency.setValueAtTime(frequency, start)
    if (pad === 'ravann') tone.frequency.exponentialRampToValueAtTime(76, start + 0.09)
    tone.connect(volume)
    tone.start()
    tone.stop(start + duration)
  }
}

function pattern(seed: number, level: number) {
  const draw = random(seed)
  const hits = shuffle(pads, draw)
  for (let i = 0; i < level; i++) hits.push(pads[draw(3)])
  return hits
}

export function Sega({ seed, level, finish }: Round) {
  const [hits] = useState(() => pattern(seed, level))
  const [cursor, setCursor] = useState(0)
  const [demo, setDemo] = useState(-1)
  const [guide, setGuide] = useState(level < 3)
  const [muted, setMuted] = useState(false)
  const [hint, setHint] = useState<ReactNode>('Tap the pictures to copy the sounds. Tap a name to hear it.')
  const audio = useRef<AudioContext | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const playing = demo >= 0

  useEffect(() => () => {
    window.clearTimeout(timer.current)
    void audio.current?.close()
  }, [])

  function play(pad: Pad) {
    if (muted) return
    try {
      const context = audio.current ??= new AudioContext()
      if (context.state === 'suspended') void context.resume().catch(() => setMuted(true))
      strike(context, pad)
    } catch {
      setMuted(true)
    }
  }

  function preview(i: number) {
    if (i === hits.length) {
      setDemo(-1)
      return
    }
    setDemo(i)
    play(hits[i])
    timer.current = window.setTimeout(() => preview(i + 1), 550)
  }

  function tap(pad: Pad) {
    play(pad)
    const next = hits[cursor]
    if (pad !== next) {
      setHint(<>You played the {names[pad]}. Try {sound[next]} on the <Kreol text={next} />.</>)
    } else if (cursor + 1 === hits.length) {
      finish({ icon: 'ravann', text: replies.sega, meaning: 'Can you repeat that?',
        note: <>Use this question to ask a musician to play the pattern again. In <Kreol text="séga tipik" />, singers improvise in Creole while the <Kreol text="ravann, maravann" /> and <Kreol text="triyang" /> keep time.</> })
    } else {
      setHint(<>{sound[pad]} · <Kreol text={pad} /> means {names[pad]}. Keep going!</>)
      setCursor(cursor + 1)
    }
  }

  return <>
    <Phrase text={segaPrompt} meaning="Listen, then play." open />
    <div className="isle-actions">
      <button className="isle-go" disabled={playing} onClick={() => preview(0)}>Play pattern</button>
      <button aria-pressed={guide} onClick={() => setGuide(!guide)}>{guide ? 'Hide cues' : 'Show cues'}</button>
    </div>
    <div className="isle-grid isle-beats">
      {hits.map((hit, i) => <span key={i} data-lit={playing ? demo === i : i < cursor} aria-current={!playing && cursor === i ? 'step' : undefined}>
        {guide || demo === i || i < cursor ? sound[hit] : i + 1}
      </span>)}
    </div>
    <div className="isle-grid">
      {pads.map(pad => <button key={pad} aria-label={`Play ${pad} · ${sound[pad]}`} disabled={playing} data-lit={hits[demo] === pad} onClick={() => tap(pad)}>
        <Sprite name={pad} size={48} /><small>{sound[pad]}</small>
      </button>)}
      {pads.map(pad => <Kreol key={`name-${pad}`} text={pad} />)}
    </div>
    <div role="status">{playing ? <>{demo + 1}. {sound[hits[demo]]} · <Kreol text={hits[demo]} /></> : hint}</div>
    <button aria-pressed={muted} disabled={playing} onClick={() => setMuted(!muted)}>{muted ? 'Enable sound' : 'Mute sound'}</button>
  </>
}
