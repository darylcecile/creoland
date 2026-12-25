import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { practice } from '../campaign/packs'
import { practiceLines, practiceTranslations } from '../game/content/practiceLines'
import { residentContexts } from '../game/content/residents'
import { residentResponses } from '../game/content/responses'
import { displayName as validateName } from '../game/profiles'
import type { Action, Practice } from '../game/types'
import { matchesReply } from '../language'
import { ListenButton, SpeechPractice } from '../practice'
import { Kreol, MixedText, PronunciationHint, ReplyChoice } from '../pronunciation'
import { Bilingual } from '../pronunciation/Bilingual'
import { StoryLine } from '../pronunciation/StoryLine'
import { Variants } from '../pronunciation/Variants'
import { hasSpeech, isCapturing, playSpeech, stopSpeech, subscribeToCapture } from '../speech'
import { textAction } from '../ui/textAction'

type Props = {
  lesson: Practice
  speaker?: string
  displayName?: string
  dispatch: (a: Action) => void
  nextLabel: string
  advance: () => void
}

// The normal replay button includes the line in its accessible name.
function ListeningPrompt({ text, speaker }: { text: string; speaker?: string }) {
  const capturing = useSyncExternalStore(subscribeToCapture, isCapturing, isCapturing)
  const [caption, setCaption] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => stopSpeech, [])

  async function play() {
    setFailed(false)
    try {
      await playSpeech(text)
    } catch {
      setFailed(true)
      setCaption(true)
    }
  }

  const audio = hasSpeech(text)
  const label = failed ? 'Retry audio' : 'Listen'
  return <div className="study-audio">
    {audio && <div className="study-line">
      <span className="study-speaker">
        {speaker && <strong>{speaker}:</strong>}
        <button type="button" className="krl-key" disabled={capturing} onClick={play} aria-label={label} title={label}>
          {!failed && <img src="/hud/sound.png" alt="" />}
          {(!speaker || failed) && label}
        </button>
      </span>
      <button type="button" className="study-link" aria-expanded={caption} onClick={() => setCaption(!caption)}>
        {caption ? 'Hide caption' : 'Show caption'}
      </button>
    </div>}
    {(!audio || failed) && <small role="status">Audio unavailable · Read the line</small>}
    {(!audio || caption) && <strong>{!audio && speaker && `${speaker}: `}<Kreol text={text} /></strong>}
  </div>
}

function ChooseName({ dispatch }: Pick<Props, 'dispatch'>) {
  const [draft, setDraft] = useState('')
  const name = validateName(draft)
  const save = textAction(draft, () => {
    if (name) dispatch({ type: 'introduce', name })
  }, !name)

  return <div className="study-answer" role="group" aria-label="Optional introduction">
    <label>What should people call you? (Optional)
      <input type="text" placeholder="Name or nickname" autoComplete="off" spellCheck={false}
        value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={save.onKeyDown} enterKeyHint="done" />
    </label>
    {draft && !name && <small role="alert">Enter a name with 1–32 characters.</small>}
    <button type="button" className="study-key" disabled={save.disabled} onClick={save.run}>Use this name</button>
  </div>
}

function repeatedResidentScene(lesson: Practice) {
  const previous = practice[practice.findIndex(turn => turn.id === lesson.id) - 1]
  if (previous?.topic !== lesson.topic) return false
  const context = residentContexts[previous.id] ?? previous.context
  return context === lesson.context
}

function Introduction({ reply, prefixes, name }: { reply: string; prefixes: readonly string[]; name?: string }) {
  // Keep personal names out of the word audio, even if they are also Kreol words.
  const start = name ? reply.toLowerCase().lastIndexOf(name.toLowerCase()) : -1
  if (start > 0 && matchesReply(reply.slice(0, start), prefixes)) {
    return <><Kreol text={reply.slice(0, start)} /><bdi>{reply.slice(start)}</bdi></>
  }
  if (matchesReply(reply, prefixes)) {
    const opening = name ? reply.replace(/[.!?]+$/, '') : reply
    return <><Kreol text={opening} />{name && <> <bdi>{name}</bdi></>}</>
  }
  return <bdi lang="mfe">{reply}</bdi>
}

export function Exchange({ lesson, speaker, displayName, dispatch, nextLabel, advance }: Props) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<{ reply: string; correct: boolean }>()
  const [writing, setWriting] = useState(false)
  const feedback = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const canonical = lesson.answers[0]
  const introducing = lesson.id === 'beginner-mic-name'
  const name = introducing ? displayName : undefined
  const example = <strong lang="mfe"><Kreol text={canonical} />{name && <> <bdi>{name}</bdi></>}</strong>
  const stimulus = lesson.mode === 'listen' ? lesson.speechText : undefined
  const attribution = stimulus && lesson.prompt.match(/^Listen to ([A-Z]\w+)\. /)
  const partnerSpeaking = lesson.id === 'beginner-art-sister' || lesson.id === 'beginner-return'
  const voice = attribution ? attribution[1] : partnerSpeaking ? speaker : undefined
  const dialogue = practiceLines[lesson.id]
  const context = dialogue?.context ?? lesson.context
  const prompt = dialogue?.prompt ?? lesson.prompt
  const instruction = attribution ? prompt.slice(attribution[0].length) : prompt
  const speaking = lesson.mode === 'speak'
  const choices = !speaking && lesson.mode !== 'type' && lesson.choices?.length ? lesson.choices : undefined
  const rehearsing = speaking && !writing
  const repeated = speaker && repeatedResidentScene(lesson)
  const response = speaker && result?.correct && residentResponses[lesson.id]
  const models = name ? [canonical, `${canonical} ${name}`] : [canonical]
  const alternative = result?.correct && !matchesReply(result.reply, models)
  const practised = () => dispatch({ type: 'spoken' })

  useLayoutEffect(() => {
    feedback.current?.focus({ preventScroll: true })
    feedback.current?.closest('.scroll')?.scrollTo(0, 0)
    if (writing && !result) input.current?.focus()
  }, [result, writing])

  function check(reply: string) {
    if (!reply.trim() || result) return
    const answers = name ? [...lesson.answers, ...lesson.answers.map(phrase => `${phrase} ${name}`)] : lesson.answers
    const correct = choices ? reply === canonical : matchesReply(reply, answers)
    setResult({ reply: reply.trim(), correct })
    dispatch({ type: 'study', lessonId: lesson.id, correct })
  }

  const reply = textAction(text, () => check(text))

  function task(line: string) {
    return stimulus ? line.replaceAll(stimulus, '…') : line
  }

  return <>
    {!result && <>
      {!repeated && <p className="study-scene"><MixedText text={task(context)} /></p>}
      {dialogue && dialogue.line !== stimulus && <Bilingual speaker={dialogue.speaker ?? speaker}
        kreol={dialogue.line} english={practiceTranslations[dialogue.line]} />}
      <strong className="study-task"><MixedText text={task(instruction)} /></strong>
    </>}
    {stimulus && !result && <ListeningPrompt text={stimulus} speaker={voice} />}
    {rehearsing && <>
      {introducing ? <>
        {!name && <ChooseName dispatch={dispatch} />}
        <p>Say {example}{!name && ', then add your name'}.</p>
      </> : <small>Practise aloud if you like. Only your typed reply counts.</small>}
      <SpeechPractice text={lesson.speechText ?? canonical} onPractised={practised} />
      <button className="study-key gold" onClick={() => setWriting(true)}>Type my reply ›</button>
    </>}
    {!rehearsing && !result && <>
      <details className="study-hint">
        <summary>Hint</summary>
        {repeated && <p className="study-scene"><MixedText text={task(context)} /></p>}
        <p><MixedText text={lesson.hint} /></p>
        {!choices && <details>
          <summary>Show a model reply</summary>
          <div className="study-line">{example}<ListenButton text={canonical} /></div>
        </details>}
      </details>
      {choices ? <>
        <PronunciationHint />
        {choices.map(choice => <ReplyChoice key={choice} className="study-key choice" text={choice} onChoose={() => check(choice)} />)}
      </> : <div className="study-answer" role="group" aria-label="Your reply">
        {introducing && <small>{name ? <>Type the opening words or include <bdi>{name}</bdi>.</> : 'Type just the words before your name.'}</small>}
        <input ref={input} lang="mfe" type="text" aria-label="Reply in Kreol" placeholder="Reply in Kreol…"
          autoComplete="off" autoCorrect="off" spellCheck={false} value={text} onChange={e => setText(e.target.value)}
          enterKeyHint="done" onKeyDown={reply.onKeyDown} />
        <button type="button" className="study-key gold" disabled={reply.disabled} onClick={reply.run}>Check reply</button>
      </div>}
      {speaking && <button className="study-link" onClick={() => setWriting(false)}>‹ Rehearse again</button>}
    </>}
    {result &&
      <div className="study-note" ref={feedback} tabIndex={-1} data-correct={result.correct}>
        <p className="study-reply"><strong>You:</strong> {introducing
          ? <Introduction reply={result.reply} prefixes={lesson.answers} name={name} />
          : <Kreol text={result.reply} />}</p>
        {response && <StoryLine speaker={speaker} text={response} name={displayName} />}
        <div className="study-feedback">
          {result.correct ? <strong>Correct reply!</strong> : <p>{choices ? 'Try another reply.' : 'I don’t recognise that wording yet.'}</p>}
        </div>
        {result.correct ? <button className="study-key gold" onClick={advance}>
          {nextLabel} ›
        </button> : <button className="study-key gold" onClick={() => setResult(undefined)}>Try again</button>}
        {stimulus && <ListeningPrompt text={stimulus} speaker={voice} />}
        {(!result.correct || alternative) && <p>{alternative ? 'Another option' : 'One way to say it'}: {example}</p>}
        {result.correct ? <SpeechPractice text={canonical} onPractised={practised} /> : <ListenButton text={canonical} />}
        <details className="study-lesson">
          <summary>{lesson.id === 'beginner-art-colour' ? 'The painting or its colours?' : 'Lesson notes'}</summary>
          <p><MixedText text={lesson.explanation} /></p>
          {!result.correct && <small>You’ll review this exchange after two more turns.</small>}
        </details>
        {result.correct && <Variants lessonId={lesson.id} />}
      </div>}
  </>
}
