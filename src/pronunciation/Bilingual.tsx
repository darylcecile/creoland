import { useState } from 'react'
import { ListenButton } from '../practice'
import { hasSpeech } from '../speech'
import { Kreol } from './index'
import { tokens } from './segments'
import './bilingual.css'

type BilingualProps = { kreol: string; english: string; audio?: string; inline?: boolean; name?: string; speaker?: string }
type Mode = 'kreol' | 'english' | 'words'

export function Bilingual(props: BilingualProps) {
  return <Line key={`${props.kreol}\n${props.english}`} {...props} />
}

function phrase(text: string, name?: string, words = false) {
  const [before, after] = text.split('{name}')
  const first = words ? <Kreol text={before} /> : before
  if (after === undefined) return first
  return <>{first}<bdi>{name}</bdi>{words ? <Kreol text={after} /> : after}</>
}

function Line({ kreol, english, audio = kreol, inline, name, speaker }: BilingualProps) {
  const [mode, setMode] = useState<Mode>('kreol')
  const translated = mode === 'english'
  const words = tokens(kreol.replace('{name}', ''))
  const canListenByWord = words.length > 1 && words.some(hasSpeech)
  const nextLanguage = translated ? 'kreol' : 'english'
  const nextMode = mode === 'words' ? 'kreol' : 'words'
  const switchLabel = translated ? 'Show Kreol' : 'Show English'
  const visible = translated ? english : kreol
  const label = speaker && <><strong className="story-speaker">{speaker}:</strong>{' '}</>

  return <span className={inline ? 'bilingual bilingual-inline' : 'bilingual'} data-mode={mode}>
    {mode === 'words' ? (
      <span>{label}{phrase(kreol, name, true)}</span>
    ) : (
      <button type="button" className="bilingual-phrase" onClick={() => setMode(nextLanguage)}
        title={switchLabel}>
        {label}<span lang={translated ? 'en' : 'mfe'} aria-live="polite">{phrase(visible, name)}</span>
        <span className="bilingual-switch" aria-label={switchLabel} role="img">
          ⇄ {translated ? 'Kreol' : 'EN'}
        </span>
      </button>
    )}
    <span className="bilingual-controls">
      <ListenButton text={audio} />
      {canListenByWord && <button type="button" className="bilingual-words"
        aria-pressed={mode === 'words'} onClick={() => setMode(nextMode)}
        title={mode === 'words' ? 'Return to the phrase' : 'Listen to individual Kreol words'}>
        {mode === 'words' && <span aria-hidden="true">✓ </span>}Words
      </button>}
    </span>
  </span>
}
