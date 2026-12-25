import { useState } from 'react'
import { practice } from '../campaign/packs'
import type { Practice } from '../game/types'
import { ListenButton, SpeechPractice } from '../practice'
import { Kreol, MixedText } from '../pronunciation'

// Link a new situation to an existing model from another conversation.
export const transferScenarios: Record<string, [modelId: string, task: string]> = {
  'advanced-musician-1': ['advanced-rumour-1', 'The musician heard the concert has moved. Ask where they got that information, then ask a follow-up question of your own.'],
  'advanced-broadcast-1': ['advanced-musician-5', 'Your guest agreed to record an interview. Ask if your station can broadcast it. How would you respond if they said no?'],
  'advanced-rumour-1': ['advanced-broadcast-4', 'A caller claims tonight’s concert is delayed. The organiser confirms the original 7 pm start. Reassure listeners about the time, then name your source.'],
  'advanced-neighbours-1': ['advanced-compromise-1', 'The band can move to the village hall. Ask the musicians how long they need it and suggest a time.'],
  'advanced-compromise-1': ['advanced-neighbours-4', 'People live above the rehearsal hall. Ask the other group’s leader to turn the volume down after eight and explain why.'],
  'advanced-mistake-1': ['advanced-broadcast-3', 'A ticket holder asks why the concert moved to the village hall. Explain that your team changed venues because of rain. Then give directions using a landmark of your choice.'],
  'advanced-proposal-1': ['advanced-rumour-3', 'A resident says the council has approved the car park. Tell Ana you don’t know if that’s true, then suggest how to check.'],
  'advanced-regret-1': ['advanced-sympathy-1', 'Your friend’s second concert was cancelled. Respond to the bad news and offer practical help.'],
}

// Supply context that these turns get from an earlier exchange.
const standaloneTasks: Record<string, string> = {
  'advanced-story-5': 'You’ve told Kai about a goat that followed you home from the market. Explain that it wanted the bananas in your bag.',
  'intermediate-wrong-replace': 'You ordered vegetable noodles. The server offers to pick out the chicken. Ask for a fresh dish instead.',
  'society-apprentice-4': 'You’ve shown Marcel how to mark fabric for a cushion cover. Invite him to try it on his own this time.',
}

export function transferCandidates(turns: Practice[]) {
  const level = Math.max(...turns.map(t => t.level))
  if (level < 3) return []
  const change = transferScenarios[turns[0].id]
  if (change) {
    const model = practice.find(t => t.id === change[0])
    if (model) return [{ model, task: change[1] }]
  }

  const skills = new Set(turns.map(t => t.skill.toLowerCase()))
  const related = practice.filter(t => t.topic !== turns[0].topic && t.level <= level && t.level >= 3 &&
    t.mode !== 'listen' && skills.has(t.skill.toLowerCase()))
  return related.map(model => {
    const task = standaloneTasks[model.id] ?? `${model.context} ${model.prompt}`
    return { model, task: `${task} Add one detail of your own.` }
  })
}

function situation(turns: Practice[]) {
  const candidates = transferCandidates(turns)
  if (!candidates.length) return
  return candidates[Math.floor(Math.random() * candidates.length)]
}

export function Transfer({ turns, onPractised }: { turns: Practice[]; onPractised: () => void }) {
  const [scenario] = useState(() => situation(turns))
  const [open, setOpen] = useState(false)
  const [revealed, setRevealed] = useState(false)
  if (!scenario) return null
  const { model, task } = scenario
  const answer = model.answers[0]

  return <>
    <button className="study-link" aria-expanded={open} onClick={() => { setOpen(!open); setRevealed(false) }}>
      {open ? 'Close speaking practice' : 'New situation · Optional speaking'}
    </button>
    {open && <div className="study-audio">
      <strong><MixedText text={task} /></strong>
      <p>Reply aloud in Kreol. Record and compare privately if you like. No score.</p>
      {/* Keep the recorder mounted without a model so revealing it preserves the take. */}
      <SpeechPractice text="" meaning="Use your own words." onPractised={onPractised} />
      <button className="study-link" aria-expanded={revealed} onClick={() => setRevealed(!revealed)}>
        {revealed ? 'Hide example' : 'Show an example opening'}
      </button>
      {revealed && <>
        <div className="study-line"><strong lang="mfe"><Kreol text={answer} /></strong><ListenButton text={answer} /></div>
        <p><MixedText text={model.explanation} /></p>
      </>}
    </div>}
  </>
}
