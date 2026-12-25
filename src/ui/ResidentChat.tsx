import { useLayoutEffect, useRef, useState } from 'react'
import { practice } from '../campaign/packs'
import { content } from '../game/content'
import { residentContexts, residentTopics } from '../game/content/residents'
import type { Dialogue, Practice } from '../game/types'
import { MixedText } from '../pronunciation'
import { Exchange } from '../study/Exchange'
import type { GameProps } from './common'

export function residentTurns({ speaker, text, lesson, askName, target, branch }: Dialogue) {
  if (lesson || askName || branch) return
  const npc = content.npcs.find(n => n.name === speaker && (target?.kind === 'npc' ? n.id === target.id : n.greeting === text))
  if (!npc) return
  const topic = residentTopics[npc.id]
  return practice.filter(turn => turn.topic === topic)
}

export function ResidentChat({ turns, dispatch, back, displayName }: {
  turns: Practice[]; dispatch: GameProps['dispatch']; back(): void; displayName?: string
}) {
  const [turn, setTurn] = useState(0)
  const body = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  const current = turns[turn]
  const speaker = content.npcs.find(npc => residentTopics[npc.id] === current.topic)?.name
  const context = residentContexts[current.id]
  const lesson = context ? { ...current, context } : current
  const last = turn === turns.length - 1
  useLayoutEffect(() => {
    body.current?.scrollTo(0, 0)
    first.current?.focus({ preventScroll: true })
  }, [turn])
  return <div className="scroll" ref={body}>
    <section className="study">
      <div className="study-line study-chat-header">
        <button ref={first} className="study-link" onClick={back}>‹ Back</button>
        <h2><MixedText text={lesson.topic} /></h2>
        <span aria-label={`Level ${lesson.level} · ${turn + 1}/${turns.length}`}>L{lesson.level} · {turn + 1}/{turns.length}</span>
      </div>
      <Exchange key={lesson.id} lesson={lesson} speaker={speaker} displayName={displayName} dispatch={dispatch}
        nextLabel={last ? 'Finish conversation' : 'Next exchange'} advance={last ? back : () => setTurn(turn + 1)} />
    </section>
  </div>
}
