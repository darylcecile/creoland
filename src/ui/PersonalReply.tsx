import { type ReactNode, useState } from 'react'
import { Kreol, PronunciationHint, ReplyChoice } from '../pronunciation'
import { Bilingual } from '../pronunciation/Bilingual'
import { textAction } from './textAction'

type Acknowledgment = { kreol: string; english: string }
type PersonalPrompt = {
  question: string; meaning: string; starter: string; examples: string[]
  response: Acknowledgment; customResponse?: Acknowledgment
  deferLastLine?: boolean
}

export const personalPrompts: Partial<Record<string, PersonalPrompt>> = {
  'radio-thanks': {
    question: 'Kot ou sorti?', meaning: 'Where are you from?',
    starter: 'Mo sorti…', examples: ['Rodrig', 'Mo sorti Moris.'],
    response: { kreol: 'A, bienveni kot nou!', english: 'Ah, welcome to our home!' },
  },
  'radio-caption': {
    deferLastLine: true,
    question: 'Ki ou kontan manze?', meaning: 'What do you like to eat?',
    starter: 'Mo kontan…', examples: ['Briyani', 'Mo kontan gato pima.'],
    response: { kreol: 'Ayo, aster mo pe gagn fin!', english: 'Oh, now I’m getting hungry!' },
    customResponse: { kreol: 'Mersi!', english: 'Thanks!' },
  },
  'radio-signoff': {
    question: 'Ki son ou pli kontan?', meaning: 'What’s your favourite sound?',
    starter: 'Mo pli kontan…', examples: ['Bri lapli', 'Mo pli kontan son ravann.'],
    response: { kreol: 'Mwa, mo pli kontan son ravann-la!', english: 'My favourite is the sound of the ravann!' },
  },
}

export function PersonalReply({ prompt, speaker, onContinue, children }: {
  prompt: PersonalPrompt; speaker: string; onContinue(): void; children?: ReactNode
}) {
  const [draft, setDraft] = useState('')
  const [reply, setReply] = useState('')
  const send = textAction(draft, () => setReply(draft.trim()))
  const exampleReply = prompt.examples.includes(reply)
  const response = exampleReply ? prompt.response : prompt.customResponse ?? prompt.response
  return <div className="scroll stack exchange" tabIndex={-1} ref={focusExchange}>
    <Bilingual speaker={speaker} kreol={prompt.question} english={prompt.meaning} />
    {reply ? <div className="stack" tabIndex={-1} ref={focusExchange}>
      <p className="player-line"><strong>You:</strong> {exampleReply ? <Kreol text={reply} /> : <bdi lang="mfe">{reply}</bdi>}</p>
      <p className="story-turn"><Bilingual inline speaker={speaker} {...response} /></p>
      {children}
      <button type="button" className="key primary" onClick={onContinue}>Continue</button>
    </div> : <>
      <PronunciationHint />
      <div className="choices" role="group" aria-label="Example replies">
        {prompt.examples.map(example => <ReplyChoice key={example} className="key reply" text={example}
          onChoose={() => setReply(example)} />)}
      </div>
      <p>Start with <Kreol text={prompt.starter} /></p>
      <div className="inline">
        <input className="field" aria-label={`Your reply to ${speaker}`} lang="mfe" placeholder="Your reply…"
          autoComplete="off" autoCorrect="off" spellCheck={false} value={draft} onChange={e => setDraft(e.target.value)}
          enterKeyHint="done" onKeyDown={send.onKeyDown} />
        <button type="button" className="key" disabled={send.disabled} onClick={send.run}>Reply</button>
      </div>
    </>}
  </div>
}

function focusExchange(node: HTMLDivElement | null) {
  node?.focus()
}
