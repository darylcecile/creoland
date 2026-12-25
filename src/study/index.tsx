import { useLayoutEffect, useRef, useState } from 'react'
import { practice } from '../campaign/packs'
import type { Action, GameState, Mastery, Practice } from '../game/types'
import { Exchange } from './Exchange'
import { Transfer } from './Transfer'
import './study.css'

type Props = { state: GameState; dispatch: (a: Action) => void }

const byTopic = new Map<string, Practice[]>()
for (const lesson of practice) {
  const turns = byTopic.get(lesson.topic) ?? []
  turns.push(lesson)
  byTopic.set(lesson.topic, turns)
}

const topics = Array.from(byTopic, ([name, turns]) => ({
  name, turns, levels: [...new Set(turns.map(t => t.level))].sort(),
  search: [name, ...turns.map(t => `${t.context} ${t.answers[0]}`)].join(' ').toLowerCase(),
}))
type Topic = typeof topics[number]

function progress(topic: Topic, mastery?: Mastery) {
  const completed = new Set(mastery?.completedLessons)
  const remaining = topic.turns.filter(lesson => !completed.has(lesson.id))
  return {
    done: topic.turns.length - remaining.length,
    complete: remaining.length === 0,
    resume: remaining.length ? topic.turns.indexOf(remaining[0]) : 0,
  }
}

function record(m?: Mastery) {
  if (!m?.attempts) return 'New'
  return `${m.correct}/${m.attempts} right · ${m.streak} in a row`
}

function firstDue(records: Record<string, Mastery>, turn: number, included: Topic[]) {
  let oldest = Infinity
  let lesson: Practice | undefined
  for (const topic of included) {
    const schedule = records[topic.name]?.reviewTurns
    if (!schedule) continue
    for (const item of topic.turns) {
      const due = schedule[item.id]
      if (due === undefined || due > turn || due >= oldest) continue
      oldest = due
      lesson = item
    }
  }
  return lesson
}

export function Study({ state: { save }, dispatch }: Props) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [topic, setTopic] = useState<Topic>()
  const [recall, setRecall] = useState<Practice>()
  const [turn, setTurn] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const [lastTopic, setLastTopic] = useState<Topic>()
  const returnTo = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const target = topic || recall ? heading.current : returnTo.current
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  }, [topic, turn, recall])

  function open(selected?: Topic) {
    if (!selected) setLastTopic(topic)
    setTopic(selected)
    const start = selected ? progress(selected, save.practice[selected.name]).resume : 0
    setTurn(start)
  }

  if (recall) {
    const close = () => setRecall(undefined)
    return <section className="study">
      <div className="study-line">
        <button className="study-link" onClick={close}>‹ Topics</button>
        <span>Review · Level {recall.level}</span>
      </div>
      <h2 ref={heading} tabIndex={-1}>{recall.topic}</h2>
      <Exchange lesson={recall} displayName={save.player.displayName} dispatch={dispatch} nextLabel="Back to topics" advance={close} />
    </section>
  }

  const studyTurn = Object.values(save.practice).reduce((sum, m) => sum + m.attempts, 0)

  function reviewButton(included: Topic[]) {
    const missed = firstDue(save.practice, studyTurn, included)
    if (!missed) return null
    function review() {
      open()
      setRecall(missed)
    }
    return <button className="study-key" onClick={review}>Review missed exchange · {missed.topic} ›</button>
  }

  if (topic) {
    const lesson = topic.turns[turn]
    const next = topics[topics.indexOf(topic) + 1]
    return <section className="study">
      <div className="study-line">
        <button className="study-link" onClick={() => open()}>‹ Topics</button>
        <span>{lesson && `Level ${lesson.level} · `}{Math.min(turn + 1, topic.turns.length)}/{topic.turns.length}</span>
      </div>
      <h2 ref={heading} tabIndex={-1}>{topic.name}</h2>
      <div className="study-track" aria-hidden="true">
        {topic.turns.map((t, i) => <span key={t.id} className={i < turn ? 'done' : i === turn ? 'here' : ''} />)}
      </div>
      {lesson ? <Exchange key={lesson.id} lesson={lesson} displayName={save.player.displayName} dispatch={dispatch}
        nextLabel={turn === topic.turns.length - 1 ? 'Finish conversation' : 'Next exchange'} advance={() => setTurn(turn + 1)} /> : <>
        <div className="study-note" role="status">
          <strong>Conversation complete!</strong>
          <p>All attempts · {record(save.practice[topic.name])}</p>
        </div>
        <Transfer turns={topic.turns} onPractised={() => dispatch({ type: 'spoken' })} />
        {reviewButton(topics)}
        {next && <button className="study-key gold" onClick={() => open(next)}>Next topic · {next.name} ›</button>}
        <button className="study-key" onClick={() => setTurn(0)}>Practise again</button>
      </>}
      {turn > 0 && <button className="study-link" onClick={() => setTurn(turn - 1)}>‹ Previous exchange</button>}
    </section>
  }

  const term = query.trim().toLowerCase()
  const library = topics.map(topic => {
    const mastery = save.practice[topic.name]
    const scheduled = Object.values(mastery?.reviewTurns ?? {})
    const review = scheduled.length ? scheduled.some(due => due <= studyTurn) : mastery?.attempts > 0 && mastery.dueTurn <= studyTurn
    return { topic, mastery, review, ...progress(topic, mastery) }
  })
  const visible = library.filter(({ topic: t, review }) => {
    if (!t.search.includes(term)) return false
    if (filter === 'review') return review
    return filter === 'all' || t.levels.some(level => String(level) === filter)
  })
  const unfinished = visible.find(item => item.done > 0 && !item.complete)
  const due = visible.filter(item => item.review).sort((a, b) => a.mastery.dueTurn - b.mastery.dueTurn)[0]
  const fresh = visible.find(item => !item.mastery?.attempts)
  const suggested = unfinished ?? due ?? fresh
  const completed = library.filter(item => item.complete).length
  const priority = [unfinished, due, fresh].filter(item => item !== undefined)
  const order = term ? visible : [...new Set([...priority, ...visible])]

  function row(item: typeof library[number]) {
    const { topic: t, done, mastery, review, complete } = item
    const featured = item === suggested && !term
    const label = item === unfinished ? 'Continue' : review ? 'Revisit topic' : 'Up next'
    const range = t.levels.length === 1 ? t.levels[0] : `${t.levels[0]}–${t.levels.at(-1)}`
    return <button key={t.name} className={`study-topic${featured ? ' featured' : ''}`}
      ref={t === lastTopic ? returnTo : undefined} onClick={() => open(t)}>
      <span className="study-level" aria-label={`Level ${range}`}>L{range}</span>
      <span>
        {featured && <small>{label}</small>}
        <strong>{t.name}</strong>
        <span>{complete ? 'Complete' : `${done}/${t.turns.length} done`} · {mastery?.attempts ? `${mastery.correct}/${mastery.attempts} right` : 'New'}
          {review && !featured && ' · Review'}
        </span>
      </span>
      <span aria-hidden="true">›</span>
    </button>
  }

  return <section className="study" aria-label="Conversation topics">
    <div className="study-line">
      <strong>{completed}/{topics.length} topics complete</strong>
      <span>{save.spoken} spoken {save.spoken === 1 ? 'rehearsal' : 'rehearsals'}</span>
    </div>
    <div className="study-find">
      <input aria-label="Search topics and phrases" type="search" placeholder="Find a topic…"
        value={query} onChange={e => setQuery(e.target.value)} />
      <select aria-label="Filter topics" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="all">All levels</option>
        {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>Level {n}</option>)}
        <option value="review">Review</option>
      </select>
    </div>
    {(term || filter !== 'all') && <div className="study-line">
      <span role="status">{visible.length} {visible.length === 1 ? 'topic' : 'topics'}</span>
      <button className="study-link" onClick={() => { setQuery(''); setFilter('all') }}>Clear filters</button>
    </div>}
    {!visible.length && <p>{filter === 'review' && !term ? 'No topics due for review.' : 'Try another topic or phrase.'}</p>}
    {reviewButton(visible.map(item => item.topic))}
    <div className="study-list">
      {order.map(row)}
    </div>
  </section>
}
