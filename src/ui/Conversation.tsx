import { useLayoutEffect, useRef, useState } from 'react'
import { content } from '../game/content'
import { practiceLines, practiceTranslations } from '../game/content/practiceLines'
import { displayName as validateName } from '../game/profiles'
import type { Dialogue, Lesson, Player } from '../game/types'
import { ListenButton, SpeechPractice } from '../practice'
import { Kreol, MixedText, PronunciationHint, ReplyChoice } from '../pronunciation'
import { Bilingual } from '../pronunciation/Bilingual'
import { segments } from '../pronunciation/segments'
import { StoryLine } from '../pronunciation/StoryLine'
import { Variants } from '../pronunciation/Variants'
import { hasSpeech } from '../speech'
import { type GameProps, Icon } from './common'
import { ItemIcon } from './ItemIcon'
import { PersonalReply, personalPrompts } from './PersonalReply'
import { ResidentChat, residentTurns } from './ResidentChat'
import { textAction } from './textAction'
import './conversation.css'

function Narrative({ text, name }: { text: string; name?: string }) {
  // The game has already inserted the player's name in the spoken line.
  if (name) {
    for (const prefix of [', ', 'Mo apel ', 'I’m ']) {
      const index = text.lastIndexOf(prefix + name)
      const start = index + prefix.length
      if (index < 0 || !/[.!?]/.test(text.charAt(start + name.length))) continue
      return <><MixedText text={text.slice(0, start)} /><bdi>{name}</bdi><MixedText text={text.slice(start + name.length)} /></>
    }
  }
  return <MixedText text={text} />
}

function Greeting({ text, name, speaker }: { text: string; name?: string; speaker: string }) {
  const [kreol, second, ...details] = text.split(/(?<=[.!?])\s+/)
  // Lina asks a follow-up question in place of an English gloss.
  const followUp = kreol === 'Alo, alo!' && second === 'Hear that hiss?'
  if (followUp) details.unshift(second)
  return <>
    <Bilingual speaker={speaker} kreol={kreol} english={followUp ? 'Hello, hello!' : second} />
    {!!details.length && <p><Narrative text={details.join(' ')} name={name} /></p>}
  </>
}

function Option({ label, action, dispatch }: Dialogue['options'][number] & Pick<GameProps, 'dispatch'>) {
  const item = action.type === 'buy' && content.items.find(entry => entry.id === action.itemId)
  if (!item) return <button className="key" onClick={() => dispatch(action)}>{label}</button>
  return <div className="inline entry">
    <ItemIcon itemId={item.id} />
    <strong style={{ flex: 1, minWidth: 0 }}><Kreol text={item.name} /></strong>
    <button type="button" className="key" style={{ flex: 'none', minWidth: 100, whiteSpace: 'nowrap' }} aria-label={`Buy ${label}`}
      onClick={() => dispatch(action)}>Buy Rs&nbsp;{item.price}</button>
  </div>
}

function DialogueOptions({ dialogue, player, dispatch }: {
  dialogue: Dialogue; player: Player; dispatch: GameProps['dispatch']
}) {
  const { options, lesson, branch } = dialogue
  const mainLesson = lesson && branch?.kind === 'quest' && content.quests.some(q => q.id === branch.id && q.kind === 'main')
  const shop = options.some(option => option.action.type === 'buy')
  const actions = <>
    {!mainLesson && player.displayName && options.some(o => o.action.type === 'side') &&
      <strong>Options for <bdi>{player.displayName}</bdi></strong>}
    {options.some(o => ['travel','bike','buy'].includes(o.action.type)) && <div className="inline"><Icon name="coin" />Rs {player.coins}</div>}
    <div className="choices" style={shop ? { gridTemplateColumns: 'repeat(auto-fit,minmax(min(270px,100%),1fr))' } : undefined}>
      {options.map(option => <Option key={option.label} {...option} dispatch={dispatch} />)}
    </div>
  </>
  if (!mainLesson) return actions
  return <details className="other-options">
    <summary>Other options</summary>
    <div className="stack">{actions}</div>
  </details>
}

function ScriptLine({ text, speaker, conceal }: { text: string; speaker: string; conceal: boolean }) {
  const english = practiceTranslations[text]
  if (english && (!conceal || !hasSpeech(text))) return <Bilingual speaker={speaker} kreol={text} english={english} />
  return <div className="inline script-line"><strong>{speaker}:</strong>
    {conceal && hasSpeech(text) ? <details><summary>Show caption</summary><Kreol text={text} /></details> : <Kreol text={text} />}
    <ListenButton text={text} />
  </div>
}

function CampaignIntro({ dialogue, name }: { dialogue: Dialogue; name?: string }) {
  const { speaker, text, target } = dialogue
  if (target?.kind !== 'npc') return <p className="turn-context">{text}</p>
  const greeting = /^“(.+?)” You reply: “/.exec(text)?.[1] ?? text
  return <p><strong>{speaker}:</strong> <Narrative text={greeting} name={name} /></p>
}

// Signs can follow the question. A later speaker always starts a new turn.
function priorLine(text: string, name?: string, reply?: string) {
  const template = name ? text.replaceAll(`, ${name}`, ', {name}') : text
  const lines = template.matchAll(/(?:(\p{Lu}[\p{L}’'-]*(?: [\p{L}’'-]+){0,2}):\s*)?“([^”]+)”/gu)
  let spoken
  for (const [line, label, words] of lines) {
    if (label && !label.endsWith('’s recording') && !content.npcs.some(npc => npc.name === label)) continue
    spoken = reply && replyKey(words) === replyKey(reply) ? undefined : line
  }
  return spoken?.replaceAll('{name}', () => name ?? 'friend')
}

function rolePlay(text: string, lesson: Lesson, speaker: string) {
  const role = practiceLines[lesson.id]
  const listening = lesson.mode === 'listen' ? lesson.speechText : undefined
  const task = role?.prompt ?? lesson.prompt
  const titleEnd = text.indexOf('”.')
  const cue = titleEnd < 0 ? '' : text.slice(0, titleEnd + 2)
  const context = text.slice(cue.length).trim()
  return {
    cue,
    context: listening ? context.replaceAll(listening, '…') : context,
    task: listening ? task.replaceAll(listening, '…') : task,
    script: role?.line === listening ? undefined : role?.line,
    speaker: role?.speaker ?? speaker,
    listening,
  }
}

function replyKey(text: string) {
  return text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

function AcceptedReply({ lesson, reply }: { lesson: Lesson; reply: string }) {
  if (lesson.id.startsWith('crew-')) return <bdi lang="en">{reply}</bdi>
  const key = replyKey(reply)
  const introducing = lesson.id.startsWith('introduce-')
  if (!introducing && lesson.answers.some(answer => replyKey(answer) === key)) return <Kreol text={reply} />
  // Introduction answers can include a saved name. Only the opening words are speech.
  if (introducing || lesson.id === 'beginner-mic-name' || lesson.id.startsWith('greet-')) {
    const intro = /^(.*?\bmo\s+(?:apel|nom)\b)(.+)$/iu.exec(reply)
    if (intro) return <><Kreol text={intro[1]} /><bdi>{intro[2]}</bdi></>
  }
  return <bdi lang="mfe">{reply}</bdi>
}

function Reply({ lesson, lang, answer }: { lesson: Lesson; lang: 'en' | 'mfe'; answer(reply: string): void }) {
  const [value, setValue] = useState('')
  const allChoicesHaveAudio = lang === 'mfe' && lesson.choices?.every(hasSpeech)
  if (lesson.choices?.length) return <>
    {lang === 'mfe' && <PronunciationHint />}
    <div className="choices">
      {lesson.choices.map(choice => <div key={choice} className="inline">
        {lang === 'mfe' ? <ReplyChoice className="key reply" text={choice} onChoose={() => answer(choice)} />
          : <button className="key reply" lang="en" onClick={() => answer(choice)}>{choice}</button>}
        {allChoicesHaveAudio && <ListenButton text={choice} />}
      </div>)}
    </div>
  </>
  const reply = textAction(value, () => answer(value))
  return <div className="inline" role="group" aria-label="Your reply">
    <input className="field" aria-label="Reply in Kreol" lang="mfe" placeholder="Reply in Kreol…" autoComplete="off"
      autoCorrect="off" spellCheck={false} value={value} onChange={e => setValue(e.target.value)}
      enterKeyHint="done" onKeyDown={reply.onKeyDown} />
    <button type="button" className="key primary" disabled={reply.disabled} onClick={reply.run}>Check</button>
  </div>
}

function ModelReply({ lesson, name }: { lesson: Lesson; name?: string }) {
  const introduction = lesson.id.startsWith('introduce-')
  const example = introduction ? 'Mo apel' : lesson.answers[0]
  return <details>
    <summary>Show a model reply</summary>
    <div className="inline">
      <strong><Kreol text={example} />{introduction && name && <> <bdi>{name}</bdi></>}</strong>
      <ListenButton text={example} />
    </div>
  </details>
}

function Completion({ text }: { text: string }) {
  const [title, reward] = text.split(/ (?:· )?(\+\d+ XP.*)$/s)
  return <p className="turn-completion" role="status"><strong>{title}</strong>{reward}</p>
}

function OptionalPractice({ lesson, reply, practised }: { lesson: Lesson; reply?: string; practised(): void }) {
  const [open, setOpen] = useState(false)
  const example = lesson.answers[0]
  return <details className="turn-practice" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Practise aloud</summary>
    {open && <>
      {reply !== example && <p>Example: <Kreol text={example} /></p>}
      <SpeechPractice text={example} onPractised={practised} />
      <Variants lessonId={lesson.id} />
    </>}
  </details>
}

export function DisplayName({ displayName, dispatch, introducing = false }: {
  displayName?: string; dispatch: GameProps['dispatch']; introducing?: boolean
}) {
  const [value, setValue] = useState(displayName ?? '')
  const name = validateName(value)
  const invalid = !!value && !name
  const save = textAction(value, () => {
    if (name) dispatch({ type: 'introduce', name })
  }, !name || name === displayName)
  const label = introducing ? 'Your name' : 'Display name'
  return <div className="stack" role="group" aria-label={introducing ? 'Introduce yourself' : 'Edit display name'}>
    {introducing ? <span hidden id="name-meaning">My name is…</span> : <label htmlFor="display-name">Display name</label>}
    <div className="inline">
      {introducing && <strong id="name-prefix"><Kreol text="Mo apel" /></strong>}
      <input id="display-name" className="field" autoFocus={introducing} autoComplete="nickname" autoCorrect="off" spellCheck={false}
        aria-label={label} placeholder={label} value={value} onChange={e => setValue(e.target.value)}
        aria-invalid={invalid} aria-describedby={invalid ? 'name-error' : introducing ? 'name-prefix name-meaning' : undefined}
        enterKeyHint="done" onKeyDown={save.onKeyDown} />
      {!introducing && <button type="button" className="key primary" disabled={save.disabled} onClick={save.run}>Save name</button>}
    </div>
    {invalid && <p id="name-error" role="alert">Enter a name with 1–32 characters.</p>}
    {introducing && <button type="button" className="key primary" disabled={save.disabled} onClick={save.run}>Introduce myself</button>}
  </div>
}

export function Conversation({ dialogue, dispatch, player }: {
  dialogue: Dialogue; dispatch: GameProps['dispatch']; player: Player
}) {
  const { lesson, feedback, options, text, storyTurn, branch } = dialogue
  const story = branch?.kind === 'quest' || (!branch && dialogue.target?.kind === 'discovery')
  const campaign = branch?.kind === 'campaign'
  const planning = lesson?.id.startsWith('crew-')
  const replyLanguage = planning ? 'en' : 'mfe'
  const [chatting, setChatting] = useState(false)
  const [followingUp, setFollowingUp] = useState(false)
  const prompt = feedback?.correct && lesson ? personalPrompts[lesson.id] : undefined
  const lead = prompt?.deferLastLine && feedback?.text.match(/(?:\p{Lu}\p{L}*: )?“[^”]+”$/u)?.[0]
  const continueDialogue = () => dispatch({ type: 'continue' })
  const turns = residentTurns(dialogue)
  const topic = turns?.[0]?.topic
  const separateTopic = topic && segments(topic).some(part => part.kreol)
  const speaker = dialogue.speaker
  const name = player.displayName
  const scene = campaign && lesson && !planning ? rolePlay(text, lesson, speaker) : undefined
  const task = scene?.task ?? lesson?.prompt
  const previous = feedback && story ? priorLine(text, name, feedback.reply) : undefined
  const practised = () => dispatch({ type: 'spoken' })
  const advance = useRef<HTMLButtonElement>(null)
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    body.current?.scrollTo(0, 0)
    if (feedback) advance.current?.focus({ preventScroll: true })
  }, [feedback, lesson])
  if (dialogue.askName) return <div className="scroll stack exchange">
    <Bilingual speaker={speaker} kreol={text}
      english={text === 'Kouma ou apele?' ? 'What’s your name?' : `My name is ${speaker}. What’s your name?`} />
    <DisplayName introducing dispatch={dispatch} />
  </div>
  if (chatting && turns?.length) return <ResidentChat turns={turns} displayName={player.displayName}
    dispatch={dispatch} back={() => setChatting(false)} />
  if (followingUp && prompt) return <PersonalReply prompt={prompt} speaker={speaker} onContinue={continueDialogue}>
    {lead && <StoryLine text={lead} name={name} speaker={speaker} />}
  </PersonalReply>
  return <div className="scroll stack exchange" ref={body}>
    {!feedback && <>
      {turns && <Greeting text={text} name={name} speaker={speaker} />}
      {story && <StoryLine text={text} name={name} speaker={speaker} />}
      {campaign && !lesson && <CampaignIntro dialogue={dialogue} name={name} />}
      {planning && <p className="turn-context">{text}</p>}
      {scene?.cue && <p>{!scene.cue.startsWith('Role-play:') && <strong>{speaker}: </strong>}<MixedText text={scene.cue} /></p>}
      {scene?.context && <p className="turn-context"><MixedText text={scene.context} /></p>}
      {!turns && !story && !campaign && <p><Narrative text={text} name={name} /></p>}
      {topic && <>
        {separateTopic && <p><MixedText text={topic} /></p>}
        <button className="key practice-chat" onClick={() => setChatting(true)}>
          Optional practice chat with {dialogue.speaker}{!separateTopic && ` · ${topic}`}</button>
      </>}
    </>}
    {previous && <StoryLine text={previous} name={name} speaker={speaker} />}
    {scene?.script && <ScriptLine text={scene.script} speaker={scene.speaker} conceal={false} />}
    {scene?.listening && <ScriptLine text={scene.listening} speaker="Recording" conceal={!feedback?.correct} />}
    {!feedback && lesson && <>
      {task && <strong className="turn-task">{planning ? task : <MixedText text={task} />}</strong>}
      {!planning && lesson.mode === 'speak' && <SpeechPractice text={lesson.speechText ?? lesson.answers[0]} onPractised={practised} />}
      <Reply lesson={lesson} lang={replyLanguage} answer={answer => dispatch({ type: 'answer', answer })} />
      <div className="turn-help">
        <details><summary>Hint</summary><p>{planning ? lesson.hint : <MixedText text={lesson.hint} />}</p></details>
        {lesson.mode === 'type' && <ModelReply lesson={lesson} name={name} />}
      </div>
    </>}
    {feedback?.correct && lesson && <>
      <div role="status" className="success stack">
        <p className="player-line"><strong>You:</strong>{' '}
          <AcceptedReply lesson={lesson} reply={feedback.reply ?? lesson.answers[0]} />{' '}
          <span role="img" aria-label="Correct">✓</span></p>
        {story && <StoryLine text={lead ? feedback.text.slice(0, -lead.length) : feedback.text} name={name} speaker={speaker} />}
        {planning && <p className="turn-context">{feedback.text}</p>}
      </div>
      {campaign && !planning && <details className="turn-note"><summary>Meaning &amp; usage</summary>
        <p><MixedText text={feedback.text} /></p>
      </details>}
    </>}
    {feedback?.correct === false && lesson && <>
      <div role="status" className="retry"><p>{planning ? feedback.text : <MixedText text={feedback.text} />}</p></div>
      {!lesson.choices?.length && <ModelReply lesson={lesson} name={player.displayName} />}
    </>}
    {dialogue.completion && <Completion text={dialogue.completion} />}
    {(feedback || !lesson && !options.length) && <button ref={advance} className="key primary"
      onClick={prompt ? () => setFollowingUp(true) : continueDialogue}>
      {feedback?.correct === false ? 'Try again' : 'Continue'}</button>}
    {feedback?.correct && lesson && !storyTurn && !planning &&
      <OptionalPractice lesson={lesson} reply={feedback.reply} practised={practised} />}
    {!feedback && !!options.length && <DialogueOptions dialogue={dialogue} player={player} dispatch={dispatch} />}
  </div>
}
