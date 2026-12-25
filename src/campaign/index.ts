import type { Adventure, CampaignAPI, CampaignContext, CampaignState, QuestStep } from '../game/types'
import { assignment, generate, restoreScript } from './adventures'
import { byId, grade } from './lessons'

function initial(): CampaignState {
  return {
    activeMs: 0, completed: 0, turn: 0, mastery: {}, milestones: [],
    adventure: null, step: 0, recent: [],
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function count(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

function restoreStep(value: unknown, adventureId: string): value is QuestStep {
  if (!record(value) || !text(value.districtId) || !text(value.dialogue) || !text(value.objective)) return false
  const { target, lesson } = value
  if (!record(target) || !text(target.id) || (target.kind !== 'npc' && target.kind !== 'discovery')) return false
  if (lesson === undefined) {
    const question = value.dialogue.indexOf(' What brings you here?”')
    if (question > 0 && value.dialogue.startsWith('“Bonzour! I’m ')) {
      value.dialogue = `${value.dialogue.slice(1, question)} Thanks for joining our radio crew.`
    }
    return true
  }
  if (!record(lesson) || !text(lesson.id)) return false
  if (lesson.id === `crew-plan-${adventureId}-role` || lesson.id === `crew-plan-${adventureId}-change`) {
    const { choices, answers } = lesson
    return target.kind === 'discovery' && lesson.mode === 'choice' && lesson.speechText === undefined
      && text(lesson.prompt) && text(lesson.hint) && text(lesson.explanation)
      && Array.isArray(choices) && choices.length === 3 && choices.every(text) && new Set(choices).size === 3
      && Array.isArray(answers) && answers.length === 1 && choices.includes(answers[0])
  }
  const source = byId.get(lesson.id)
  if (!source) return false
  // Profiles embed a snapshot of each exercise. The ID survives script corrections.
  const caption = restoreScript(source, value.dialogue)
  if (caption !== value.dialogue) value.dialogue = caption
  if (!Object.is(lesson, source)) value.lesson = source
  return true
}

function valid(value: unknown): value is CampaignState {
  if (!record(value) || !count(value.activeMs) || !count(value.completed) || !count(value.step) || !count(value.turn)) return false
  if (!Array.isArray(value.milestones) || !value.milestones.every(text)
    || !Array.isArray(value.recent) || !value.recent.every(text) || value.recent.length > 32) return false
  if (!record(value.mastery) || !Object.values(value.mastery).every(m => record(m)
    && count(m.correct) && count(m.attempts) && count(m.streak) && count(m.dueTurn)
    && m.streak <= m.correct && m.correct <= m.attempts)) return false
  const job = value.adventure
  if (job === null) return value.step === 0 && value.completed === 0 && value.turn === 0
  if (!record(job) || !text(job.id) || !text(job.title) || !Array.isArray(job.steps)) return false
  const id = job.id
  return value.step < job.steps.length && job.steps.every(step => restoreStep(step, id)) && job.steps.some(s => s.target.kind === 'npc')
    && record(job.reward) && count(job.reward.coins) && count(job.reward.xp) && job.reward.itemId === undefined
}

function invitation(adventure: Adventure, context: CampaignContext) {
  const first = adventure.steps[0]
  const district = context.content.districts.find(d => d.id === first.districtId)!
  const sponsor = context.content.npcs.find(n => first.target.kind === 'npc' && n.id === first.target.id)!
  return `Meet ${sponsor.name} in ${district.name} to record the next radio episode.`
}

function finish(state: CampaignState, adventure: Adventure, context: CampaignContext) {
  const { team, outcome, phase, round, visit } = assignment(state.completed, context.seed)
  const sponsor = adventure.steps.find(s => s.target.kind === 'npc')!.target
  const name = context.content.npcs.find(n => sponsor.kind === 'npc' && n.id === sponsor.id)?.name ?? 'Team lead'
  const progress = phase === 5 ? 'Complete' : `${phase + 1}/6`
  const title = visit < 5 ? 'Contributor' : visit < 59 ? 'Partner' : 'Steward'
  const assisted = state.recent.some(key => key.startsWith('!'))
  const trust = assisted ? 'Mentor referral' : 'Independent handoff'
  const delivered = Math.floor((visit + 1) / team.jobs.length)
  const card = `${team.name} · ${title} with ${name} · ${outcome} (${progress}) · ${trust} · ${delivered} projects delivered`
  const milestones = state.milestones.filter(entry => !entry.startsWith(`${team.name} ·`) && !entry.startsWith('Island tour '))
  const completed = state.completed + 1
  const tour = `Island tour ${round + 1} · ${completed} commissions delivered`
  const recent = historyAfter(state, adventure)
  const next = { ...state, step: 0, completed, milestones: [...milestones, card, tour], recent }
  const upcoming = generate(next, context)
  return {
    state: { ...next, adventure: upcoming },
    reward: adventure.reward, message: `${name} signed off: ${outcome} · ${progress}. ${invitation(upcoming, context)}`,
  }
}

function historyAfter(state: CampaignState, adventure: Adventure) {
  const lines = adventure.steps.flatMap(s => s.lesson ? byId.get(s.lesson.id) ?? [] : [])
  const topics = new Set(lines.map(line => line.topic))
  const prior = state.recent.filter(key => !key.startsWith('!') && !key.startsWith('?'))
  // A retry in this job (!) enters the recall queue (?). Retire it only when
  // it has been practised in a later job and the player needed no further retry.
  const pending = state.recent.filter(key => key.startsWith('?') && !lines.some(line => line.id === key.slice(1)))
  const missed = state.recent.filter(key => key.startsWith('!')).map(key => `?${key.slice(1)}`)
  return [...prior, ...topics].slice(-10).concat([...new Set([...pending, ...missed])].slice(-12))
}

const advance: CampaignAPI['advance'] = (state, event, context) => {
  if (event.type === 'activity') {
    const delta = Math.floor(event.ms)
    if (delta <= 0 || !count(state.activeMs + delta)) return { state }
    return { state: { ...state, activeMs: state.activeMs + delta } }
  }
  const { adventure, step } = state
  if (event.type === 'start') {
    if (adventure || !context.unlocked.length) return { state }
    const first = generate(state, context)
    return { state: { ...state, adventure: first }, message: invitation(first, context) }
  }
  const current = adventure?.steps[step]
  if (!adventure || !current || current.districtId !== context.districtId) return { state }
  let next = state
  if (event.type === 'answer') {
    if (current.lesson?.id !== event.lessonId) return { state }
    const line = byId.get(event.lessonId)
    if (line) next = grade(state, line, event.correct)
    if (!event.correct) return { state: next }
  } else if (current.lesson || current.target.kind !== event.target.kind
    || !('id' in current.target) || !('id' in event.target) || current.target.id !== event.target.id) {
    return { state }
  }
  if (step + 1 < adventure.steps.length) return { state: { ...next, step: step + 1 } }
  return finish(next, adventure, context)
}

export const campaign: CampaignAPI = { initial, valid, advance }
