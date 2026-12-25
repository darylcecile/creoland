import { matchesReply } from '../language'
import { content } from './content'
import { storyOpenings } from './content/openings'
import { displayName } from './profiles'
import { advanceCampaign, advanceQuest, currentStep, grant, learnName, matchesTarget } from './progress'
import { directions, services } from './services'
import type { Dialogue, GameState, Lesson, Quest, QuestStep, Save, Target } from './types'

type Encounter = NonNullable<Dialogue['target']>

function personalize(save: Save, text: string) {
  return text.replaceAll('{name}', () => save.player.displayName ?? 'friend')
}

function openingIndex(save: Save, lessonId: string) {
  const next = save.storyOpening?.lessonId === lessonId ? save.storyOpening.next : 0
  const id = storyOpenings[lessonId]?.[next]?.lesson.id
  if (id?.startsWith('introduce-') && save.nameExchanges?.[id.slice('introduce-'.length)] === 'exchanged') return next + 1
  return next
}

function pendingTurn(save: Save, lesson: Lesson) {
  return storyOpenings[lesson.id]?.[openingIndex(save, lesson.id)]
}

function encounter(state: GameState, target: Encounter): Dialogue | null {
  const { save } = state
  const { player } = save
  if (target.kind === 'npc') {
    const npc = content.npcs.find(n => n.id === target.id && n.districtId === player.districtId)
    if (!npc) return null
    if (!player.displayName && save.questSteps.invitation > 0 && npc.role === 'resident') {
      const { objective, finished } = state
      const lesson = !finished && matchesTarget(save, objective, target) && objective.lesson
      const pendingId = lesson && pendingTurn(save, lesson)?.lesson.id
      if (pendingId !== `greet-${npc.id}` && pendingId !== `hello-${npc.id}`) {
        const greeted = save.nameExchanges?.[npc.id] || (lesson && openingIndex(save, lesson.id) > 0)
        if (!greeted) learnName(save, npc.id)
        return {
          target, speaker: npc.name, askName: true, options: [],
          text: greeted ? 'Kouma ou apele?' : `Mo apel ${npc.name}. Kouma ou apele?`,
        }
      }
    }
    let text = personalize(save, npc.greeting)
    if (save.nameExchanges?.[npc.id]) text = text.replace(`Mo apel ${npc.name}. I’m ${npc.name}.`, 'Alo! Hi!')
    return { target, speaker: npc.name, text, options: services(npc.role, player) }
  }
  const site = content.discoveries.find(d => d.id === target.id && d.districtId === player.districtId)
  if (!site) return null
  if (!save.discovered.includes(site.id)) {
    save.discovered = [...save.discovered, site.id]
    state.notice = grant(save, site.reward)
  }
  return { target, speaker: site.name, text: personalize(save, site.description), options: [] }
}

function storyLesson(lesson: Lesson, name?: string): Lesson {
  if (!lesson.id.startsWith('introduce-') || !name) return lesson
  const prefixes = new Set([...lesson.answers, 'Mo nom', 'Mwa, mo apel'])
  const replies = Array.from(prefixes, prefix => `${prefix} ${name}`)
  const answers = replies.flatMap(reply => [reply, `Bonzour! ${reply}`, `Alo! ${reply}`])
  return { ...lesson, answers }
}

function openTurn(state: GameState, dialogue: Dialogue, step: QuestStep, quest?: Quest) {
  const { save } = state
  const branch: Dialogue['branch'] = quest
    ? { kind: 'quest', id: quest.id }
    : { kind: 'campaign', id: save.campaign.adventure!.id }
  const turn = quest?.kind === 'main' && step.lesson ? pendingTurn(save, step.lesson) : undefined
  const lesson = turn ? storyLesson(turn.lesson, save.player.displayName) : step.lesson
  let text = personalize(save, turn?.text ?? step.dialogue)
  if (lesson?.id === 'radio-signoff' && save.canonicalRadioGreeting !== true) {
    text = text.replace('Opening tape: “Bonzour zot tou!”', 'Your recorded greeting plays.')
  }
  state.dialogue = { ...dialogue, branch, text, lesson, storyTurn: !!turn, completion: undefined }
  if (step.lesson) return

  const message = quest ? advanceQuest(save, quest) : advanceCampaign(save, { type: 'interact', target: step.target })
  if (message) state.dialogue.completion = message
  if (dialogue.options.length) {
    state.dialogue.options = [{ label: 'Continue', action: { type: 'continue' } }, ...dialogue.options]
  }
}

export function chooseAdventure(state: GameState) {
  const { dialogue, objective } = state
  if (!dialogue?.options.some(option => option.action.type === 'campaign') || !objective) return
  openTurn(state, { ...dialogue, options: [] }, objective)
}

export function chooseSide(state: GameState, id: string) {
  const { dialogue, save } = state
  if (!dialogue?.target || dialogue.feedback || !dialogue.options.some(({ action }) => action.type === 'side' && action.id === id)) return
  const quest = content.quests.find(q => q.kind === 'side' && q.id === id)
  if (!quest) return
  const step = currentStep(save, quest)
  if (!matchesTarget(save, step, dialogue.target)) return
  if (step.lesson && save.questSteps[id] === undefined) save.questSteps = { ...save.questSteps, [id]: 0 }
  openTurn(state, { ...dialogue, options: [] }, step, quest)
}

export function introduce(state: GameState, input: string) {
  const name = displayName(input)
  if (!name) return
  state.save.player.displayName = name
  const { dialogue, save } = state
  if (!dialogue?.askName || !dialogue.target) return
  save.nameExchanges = { ...save.nameExchanges, [dialogue.target.id]: 'exchanged' }
  startConversation(state, dialogue.target)
}

export function interact(state: GameState, target: Target) {
  if (state.dialogue) return
  state.notice = null
  if (target.kind === 'bus' || target.kind === 'exit') {
    state.dialogue = directions(state, target)
    return
  }
  startConversation(state, target)
}

function startConversation(state: GameState, target: Encounter) {
  const { save, objective } = state
  const dialogue = encounter(state, target)
  state.dialogue = dialogue
  if (!dialogue || dialogue.askName) return

  for (const quest of content.quests) {
    if (quest.kind !== 'side' || !matchesTarget(save, currentStep(save, quest), target)) continue
    const verb = save.questSteps[quest.id] === undefined ? 'Help' : 'Continue'
    dialogue.options.push({ label: `${verb}: ${quest.title}`, action: { type: 'side', id: quest.id } })
  }
  if (!matchesTarget(save, objective, target)) {
    // A story turn replaces the free greeting, so only count a name actually shown.
    if (target.kind === 'npc' && dialogue.text.startsWith(`Mo apel ${dialogue.speaker}.`)) learnName(save, target.id)
    return
  }
  if (state.finished && dialogue.options.some(({ action }) => action.type === 'side')) {
    dialogue.options.unshift({ label: save.campaign.adventure!.title, action: { type: 'campaign' } })
    return
  }
  if (state.finished) return openTurn(state, dialogue, objective)
  const chapter = content.quests.find(q => q.kind === 'main' && currentStep(save, q) === objective)
  if (chapter) openTurn(state, dialogue, objective, chapter)
}

export function continueDialogue(state: GameState) {
  const { dialogue, save } = state
  if (!dialogue || dialogue.askName) return
  if (dialogue.feedback?.correct === false) {
    state.dialogue = { ...dialogue, feedback: undefined }
    return
  }
  state.dialogue = null
  const { branch, target } = dialogue
  if (!target || !branch || (dialogue.lesson && !dialogue.feedback)) return
  if (dialogue.storyTurn) return startConversation(state, target)

  const quest = content.quests.find(q => branch.kind === 'quest' && q.id === branch.id)
  if (branch.kind === 'campaign' && save.campaign.adventure?.id !== branch.id) return
  const step = quest ? currentStep(save, quest) : state.objective
  if (!matchesTarget(save, step, target)) return
  if (quest?.kind === 'main') return startConversation(state, target)
  const next = encounter(state, target)
  if (!next || next.askName) state.dialogue = next
  else openTurn(state, next, step, quest)
}

function gradeReply(input: string, lesson: Lesson, dialogue: Dialogue, name?: string) {
  if (lesson.choices?.length) return input === lesson.answers[0]
  if (lesson.id === 'beginner-mic-name' && name) {
    const named = lesson.answers.map(prefix => `${prefix} ${name}`)
    return matchesReply(input, [...lesson.answers, ...named])
  }
  if (dialogue.storyTurn && lesson.id === `hello-${dialogue.target?.id}`) {
    if (matchesReply(input, lesson.answers)) return true
    const followUps = lesson.answers.map(reply => `${reply} Ek ou?`)
    return matchesReply(input, followUps) && 'asked-back'
  }
  if (dialogue.storyTurn && lesson.id.startsWith('introduce-')) {
    if (!name || matchesReply(input, ['Mo apel', 'Mo nom'])) return false
    // The spelling matcher strips symbols, including names made entirely of emoji.
    if (!/[\p{L}\p{N}]/u.test(name)) return lesson.answers.includes(input.trim())
  }
  if (!dialogue.storyTurn || lesson.id !== `greet-${dialogue.target?.id}`) return matchesReply(input, lesson.answers)

  const greetings = lesson.answers.flatMap(reply => [reply, `${reply} ${dialogue.speaker}`])
  if (matchesReply(input, greetings)) return true
  if (!name || (!/[\p{L}\p{N}]/u.test(name) && !input.includes(name))) return false
  const introductions = greetings.map(reply => `${reply} Mo apel ${name}`)
  return matchesReply(input, introductions) && 'introduced'
}

function advanceOpening(save: Save, original: Lesson, dialogue: Dialogue, lesson: Lesson, introduced: boolean) {
  const id = dialogue.target!.id
  const known = save.nameExchanges?.[id]
  let response = lesson.explanation
  const introduction = `Mo apel ${dialogue.speaker}.`
  if (lesson.id === `greet-${id}` && response.includes(introduction)) {
    if (known) response = response.replace(`Bonzour! ${introduction}`, 'Alo!').replace(`Alo! ${introduction}`, 'Alo!')
    learnName(save, id)
  }

  let next = openingIndex(save, original.id) + 1
  const following = storyOpenings[original.id]?.[next]
  if (following?.lesson.id === `introduce-${id}` && (introduced || known === 'exchanged')) {
    if (known !== 'exchanged') response += ` ${following.lesson.explanation}`
    next++
  }
  if (introduced || lesson.id === `introduce-${id}`) {
    save.nameExchanges = { ...save.nameExchanges, [id]: 'exchanged' }
  }
  save.storyOpening = { lessonId: original.id, next }
  return response
}

export function answer(state: GameState, input: string) {
  const { dialogue, save } = state
  const lesson = dialogue?.lesson
  if (!dialogue || !lesson || dialogue.feedback?.correct) return
  const reply = input.trim()
  const grade = gradeReply(reply, lesson, dialogue, save.player.displayName)
  const correct = Boolean(grade)
  const { branch } = dialogue
  const quest = content.quests.find(entry => branch?.kind === 'quest' && entry.id === branch.id)
  let message = ''
  let response = correct ? lesson.explanation : lesson.hint
  const original = quest && currentStep(save, quest)?.lesson
  if (dialogue.storyTurn) {
    if (quest?.kind !== 'main' || !original || pendingTurn(save, original)?.lesson.id !== lesson.id) return
    if (correct) response = advanceOpening(save, original, dialogue, lesson, grade === 'introduced')
    if (grade === 'asked-back') response = `“Mo bien, mersi.” ${response}`
  } else if (quest && original === lesson) {
    if (correct) {
      if (quest.kind === 'main') delete save.storyOpening
      if (lesson.id === 'radio-mic') save.canonicalRadioGreeting = matchesReply(reply, [lesson.answers[0], 'Bonzoor zot tou!'])
      message = advanceQuest(save, quest)
    }
  } else if (branch?.kind === 'campaign' && save.campaign.adventure?.id === branch.id && state.objective?.lesson === lesson) {
    message = advanceCampaign(save, { type: 'answer', lessonId: lesson.id, correct })
  } else return

  const feedback = { correct, text: personalize(save, response), reply }
  state.dialogue = { ...dialogue, feedback, completion: message || undefined }
}
