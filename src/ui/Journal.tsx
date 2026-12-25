import { useState } from 'react'
import { Activities } from '../activities'
import { Study } from '../study'
import { content } from '../game'
import type { GameState, Mastery } from '../game/types'
import { district, Icon, type GameProps } from './common'

function Quests({ state, map }: { state: GameState; map(): void }) {
  const { save, objective } = state
  const { adventure, step } = save.campaign
  const chapters = content.quests.filter(q => q.kind === 'main')
  const chapter = chapters.find(q => !save.completed.includes(q.id))
  const current = chapter ?? adventure
  const index = chapter ? (save.questSteps[chapter.id] ?? 0) : step
  const remaining = content.quests.filter(q => q.kind === 'side' && !save.completed.includes(q.id))
  const errands = remaining.filter(q => q.requires.every(id => save.completed.includes(id)))
  return <div className="stack">
    {current && objective && <section className="quest stack">
      {chapter && <div className="quest-art" aria-hidden="true" />}
      <span>{chapter ? `Chapter ${chapters.indexOf(chapter) + 1}` : `Adventure ${save.campaign.completed + 1}`} · Step {index + 1}/{current.steps.length}</span>
      <h2>{current.title}</h2><p>{objective.objective}</p>
      <button className="key" onClick={map}><Icon name="pin" />{district(objective.districtId).name} · Map</button>
    </section>}
    <h2>Side quests</h2>
    {!errands.length && <p>{remaining.length ? 'No open errands. Check back after the next chapter.' : 'All side quests complete.'}</p>}
    {errands.map(q => {
      const next = q.steps[save.questSteps[q.id] ?? 0]
      const place = district(next.districtId)
      return <section className="entry" key={q.id}>
        <strong>{q.title}</strong> · {place.name}
        <p>{state.unlocked.includes(place.id) ? next.objective : `Opens at ${place.minXp} XP`}</p>
        <small>+{q.reward.xp} XP · Rs {q.reward.coins}</small>
      </section>
    })}
    <h2>Completed · {save.completed.length}/{content.quests.length}</h2>
    {content.quests.filter(q => save.completed.includes(q.id)).map(q => <div key={q.id}>{q.title}</div>)}
  </div>
}

function Scores({ name, records }: { name: string; records: Record<string, Mastery> }) {
  const entries = Object.entries(records)
  return <details><summary>{name} · {entries.length}</summary>
    {entries.length === 0 && <p>Complete a reply to see your results here.</p>}
    {entries.map(([topic, m]) => <div className="entry" key={topic}><strong>{topic.replaceAll('-', ' ')}</strong>
      <p>{m.correct}/{m.attempts} right · {m.streak} in a row</p></div>)}
  </details>
}

function Progress({ state }: { state: GameState }) {
  const { campaign, practice, activities, spoken, player, visited, discovered } = state.save
  const seconds = Math.floor(campaign.activeMs / 1000)
  return <div className="stack">
    <h2>{player.displayName ?? 'Your progress'} · {player.xp} XP</h2>
    <div className="quest stack">
      <strong>Active play · {Math.floor(seconds / 3600)}h {Math.floor(seconds / 60) % 60}m {seconds % 60}s</strong>
      <progress aria-label="Active hours" max={1440} value={seconds / 3600} />
      <span>Goal: 1,440 hours. Time pauses when you leave or stop playing.</span>
    </div>
    <div>{state.finished ? 'Story complete' : 'Story in progress'} · {campaign.completed} {campaign.completed === 1 ? 'adventure' : 'adventures'}</div>
    <div>{visited.length}/{content.districts.length} districts · {discovered.length}/{content.discoveries.length} discoveries</div>
    <div>{activities} activity {activities === 1 ? 'round' : 'rounds'} · {spoken} spoken {spoken === 1 ? 'rehearsal' : 'rehearsals'}</div>
    <h2>Mastery</h2>
    <Scores name="Study topics" records={practice} />
    <Scores name="Adventure skills" records={campaign.mastery} />
    <h2>Milestones</h2>
    {!campaign.milestones.length && <p>Your adventure milestones will appear here.</p>}
    {campaign.milestones.map(m => <div className="inline" key={m}><Icon name="star" />{m}</div>)}
  </div>
}

export function Journal({ state, dispatch, map }: GameProps & { map(): void }) {
  const [tab, change] = useState('Quests')
  const { seed, activities } = state.save
  const level = state.unlocked.length - 1
  return <>
    <div className="tabs">{['Quests', 'Study', 'Activities', 'Progress'].map(name =>
      <button key={name} aria-pressed={tab === name} onClick={() => change(name)}>{name}</button>)}</div>
    <div key={tab} className="scroll">
      {tab === 'Quests' && <Quests state={state} map={map} />}
      {tab === 'Study' && <Study state={state} dispatch={dispatch} />}
      {tab === 'Activities' && <div className="stack">
        <div>Level {level + 1} · {activities} {activities === 1 ? 'round' : 'rounds'} completed</div>
        <Activities seed={seed} level={level} completed={activities} onComplete={() => dispatch({ type: 'miniGame' })} />
      </div>}
      {tab === 'Progress' && <Progress state={state} />}
    </div>
  </>
}
