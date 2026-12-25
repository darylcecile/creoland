import { campaign } from '../campaign'
import { practice } from '../campaign/packs'
import { content } from './content'
import type { CampaignEvent, Dialogue, GameState, Quest, QuestStep, Reward, Save, Target } from './types'

export const studyTopics = new Map(practice.map(lesson => [lesson.id, lesson.topic]))
const story = content.quests.filter(quest => quest.kind === 'main')

function unlocked(save: Save) {
  return content.districts.filter(district => district.minXp <= save.player.xp).map(district => district.id)
}

export function currentStep(save: Save, quest: Quest) {
  if (!quest.requires.every(id => save.completed.includes(id))) return null
  return quest.steps[save.questSteps[quest.id] ?? 0] ?? null
}

export function progress(save: Save) {
  const chapter = story.find(quest => !save.completed.includes(quest.id))
  const { adventure, step } = save.campaign
  const objective = chapter ? currentStep(save, chapter) : adventure?.steps[step] ?? null
  return { unlocked: unlocked(save), finished: !chapter, objective }
}

export function matchesTarget(save: Save, step: QuestStep | null, target: Target): step is QuestStep {
  return target.kind !== 'bus' && target.kind !== 'exit' && step?.districtId === save.player.districtId
    && step.target.kind === target.kind && step.target.id === target.id
}

// Each dispatch owns a fresh Save and Player. Replace nested collections on write.
export function grant(save: Save, { xp, coins, itemId }: Reward) {
  const { player } = save
  const details: string[] = []
  player.xp += xp
  player.coins += coins
  if (xp) details.push(`+${xp} XP`)
  if (coins) details.push(`+Rs ${coins}`)
  if (itemId) {
    player.inventory = { ...player.inventory, [itemId]: (player.inventory[itemId] ?? 0) + 1 }
    details.push(content.items.find(item => item.id === itemId)?.name ?? itemId)
  }
  return details.join(' · ')
}

export function advanceCampaign(save: Save, event: CampaignEvent) {
  const result = campaign.advance(save.campaign, event, {
    content, seed: save.seed, districtId: save.player.districtId, unlocked: unlocked(save),
  })
  save.campaign = result.state
  const reward = result.reward && grant(save, result.reward)
  return [result.message, reward].filter(Boolean).join(' · ')
}

export function advanceQuest(save: Save, quest: Quest) {
  const index = (save.questSteps[quest.id] ?? 0) + 1
  save.questSteps = { ...save.questSteps, [quest.id]: index }
  if (index < quest.steps.length) return ''

  save.completed = [...save.completed, quest.id]
  const reward = grant(save, quest.reward)
  const message = `${quest.title} complete! ${reward}`
  if (quest.kind !== 'main' || !progress(save).finished) return message

  const start = advanceCampaign(save, { type: 'start' })
  return `${message} The island is on air! Lina’s studio is open for new programmes. ${start}`.trim()
}

export function learnName(save: Save, id: string) {
  if (!save.nameExchanges?.[id]) save.nameExchanges = { ...save.nameExchanges, [id]: 'known' }
}

export function study(save: Save, lessonId: string, correct: boolean, dialogue?: Dialogue | null) {
  const topic = studyTopics.get(lessonId)
  if (!topic) return ''
  if (correct && lessonId === 'beginner-table-name' && dialogue?.target?.kind === 'npc'
    && dialogue.target.id === 'mira' && !dialogue.branch && !dialogue.askName) learnName(save, 'mira')
  const previous = save.practice[topic]
  const completed = previous?.completedLessons ?? []
  const firstCompletion = correct && !completed.includes(lessonId)
  const streak = correct ? (previous?.streak ?? 0) + 1 : 0
  const attempts = (previous?.attempts ?? 0) + 1
  const turn = Object.values(save.practice).reduce((total, mastery) => total + mastery.attempts, 1)
  const reviewTurns = { ...previous?.reviewTurns }
  const due = reviewTurns[lessonId]
  // A correction while the model is still fresh needs two other turns before recall.
  if (!correct || (due !== undefined && turn - 1 < due)) reviewTurns[lessonId] = turn + 2
  else delete reviewTurns[lessonId]
  save.practice = {
    ...save.practice,
    [topic]: {
      attempts, streak, correct: (previous?.correct ?? 0) + Number(correct),
      completedLessons: firstCompletion ? [...completed, lessonId] : completed,
      reviewTurns,
      dueTurn: turn + 2 ** Math.min(streak, 5),
    },
  }
  if (!firstCompletion) return ''
  const xp = previous?.correct ? 3 : 10
  return grant(save, { xp, coins: 1 })
}

export function updateIsland(state: GameState) {
  const { save } = state
  const next = progress(save)
  const opened = content.districts.filter(d => next.unlocked.includes(d.id) && !state.unlocked.includes(d.id))
  const turns = save.completed.length + save.discovered.length + save.campaign.completed + save.activities
  const season = Math.floor(turns / 4) % 2 === 0 ? 'dry' : 'wet'
  const messages = opened.map(d => `${d.name} unlocked!`)
  if (season !== save.season) messages.push(`The ${season} season has started.`)
  save.season = season
  Object.assign(state, next)
  if (messages.length) state.notice = [state.notice, ...messages].filter(Boolean).join(' ')
}
