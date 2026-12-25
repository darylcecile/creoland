import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import { writeFileSync } from 'node:fs'
import { campaign } from '../../src/campaign'
import { assignment } from '../../src/campaign/adventures'
import { practice } from '../../src/campaign/packs'
import { answer as gradeDialogue, continueDialogue } from '../../src/game/dialogue'
import { residentContexts, residentTopics } from '../../src/game/content/residents'
import type { Action, Lesson, Practice, QuestStep, Target } from '../../src/game/types'
import { matchesReply } from '../../src/language'
import { residentTurns } from '../../src/ui/ResidentChat'
import { buildLayout } from '../../src/world/layout'

const records = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', { value: {
  get length() { return records.size },
  key: (i: number) => [...records.keys()][i] ?? null,
  getItem: (key: string) => records.get(key) ?? null,
  setItem: (key: string, value: string) => records.set(key, value),
} })
const { content, createGame, listProfiles } = await import('../../src/game')
const { districts, quests, npcs, items, discoveries } = content
const lessons = new Map(practice.map(p => [p.id, p]))
const evidence: Record<string, unknown> = {}
const clean = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')
const namedTopics = [
  'Holding a conversation', 'Getting to know someone', 'Introducing yourself',
  'Shopping at the bazar', 'Negotiating prices', 'Getting a taxi maron',
  'Asking for directions', 'Ordering food', 'Making plans', 'Telling a story',
  'Handling misunderstandings',
]

function exchange(l: Practice) {
  const parts = [l.prompt, l.speechText ?? '', l.context, l.answers[0]]
  return JSON.stringify(parts.map(s => clean(s.normalize('NFC').replace(/\p{P}/gu, ' '))))
}

function checkLesson(l: Lesson) {
  assert([l.id, l.prompt, l.hint, l.explanation, l.answers[0]].every(s => s?.trim()), l.id)
  for (const reply of l.answers) assert(matchesReply(reply, l.answers), `${l.id}: ${reply}`)
  if (l.choices) {
    assert(l.choices.includes(l.answers[0]) && l.choices.length >= 2, l.id)
    assert.equal(new Set(l.choices.map(clean)).size, l.choices.length, l.id)
    assert.equal(l.choices.filter(c => matchesReply(c, l.answers)).length, 1, l.id)
  }
}

function catalogue() {
  assert.equal(lessons.size, practice.length, 'unique lesson IDs')
  const topics = new Map<string, Set<string>>()
  const modes = new Map<string, Set<string>>()
  const packs = ['beginner', 'home', 'intermediate', 'services', 'advanced', 'society', 'culture', 'nature']
  for (const pack of packs) {
    const entries = practice.filter(l => l.id.startsWith(pack))
    assert.equal(new Set(entries.map(l => clean(l.topic))).size, 18, pack)
  }
  for (const l of practice) {
    checkLesson(l)
    assert(l.context.trim() && l.skill.trim() && l.topic.trim() && l.mode, l.id)
    if (l.mode === 'choice') assert(l.choices, l.id)
    if (l.mode === 'type') assert(!l.choices, l.id)
    if (l.mode === 'listen' || l.mode === 'speak') assert(l.speechText?.trim(), l.id)
    if (l.mode === 'speak') assert.equal(l.speechText, l.answers[0], l.id)
    const key = l.topic
    if (!modes.has(key)) modes.set(key, new Set())
    modes.get(key)!.add(l.mode)
    if (!topics.has(key)) topics.set(key, new Set())
    topics.get(key)!.add(exchange(l))
  }
  const exchanges = Object.fromEntries([...topics].map(([topic, set]) => [topic, set.size]))
  const named = namedTopics.filter(topic => topics.has(topic))
  const additional = [...topics.keys()].filter(topic => !namedTopics.includes(topic))
  evidence.catalogue = { lessons: lessons.size, totalTopics: topics.size, named, additionalTopics: additional.length, exchanges }
  assert.deepEqual(named, namedTopics, 'Required topic labels')
  assert.equal(additional.length, 133)
  assert.equal(topics.size, 144)
  assert.equal(new Set([...topics.keys()].map(clean)).size, 144)
  for (const [topic, count] of Object.entries(exchanges)) assert(count >= 5, topic)
  for (const [topic, set] of modes) assert.deepEqual([...set].sort(), ['choice', 'listen', 'speak', 'type'], topic)
  assert.equal(new Set(practice.map(l => l.level)).size, 5)
}

let game = createGame('Ari')
const state = () => game.getSnapshot()
const save = () => state().save
const player = () => save().player
const seasons = new Set([save().season])
function send(action: Action) {
  game.dispatch(action)
  assert.equal(state().saveError, null)
  seasons.add(save().season)
}
function resume() {
  const { save: before, objective } = state()
  game = createGame(before.player.name)
  // JSON omits optional fields set to undefined.
  const stored = (value: unknown) => JSON.parse(JSON.stringify(value))
  assert.deepEqual(stored(save()), stored(before))
  assert.deepEqual(stored(state().objective), stored(objective))
}

function layout(seed: number) {
  return districts.map(({ id, neighbours }) => {
    const { targets, props, walkable, spawn } = buildLayout(content, id, seed)
    const expected: Target[] = [{ kind: 'bus' }]
    const residents = targets.filter(t => t.target.kind === 'npc')
    assert.equal(residents.length, 16, id)
    for (const n of npcs.filter(n => n.districtId === id)) {
      const site = residents.find(t => t.target.kind === 'npc' && t.target.id === n.id)
      assert(site && site.name === n.name && site.sprite === n.sprite, `${id}: ${n.name}`)
      expected.push(site.target)
    }
    for (const d of discoveries.filter(d => d.districtId === id)) expected.push({ kind: 'discovery', id: d.id })
    for (const dest of neighbours) {
      assert(districts.find(d => d.id === dest)?.neighbours.includes(id), `${id} ↔ ${dest}`)
      expected.push({ kind: 'exit', id: dest })
    }
    const queue = [[spawn.x, spawn.y]]
    const reached = new Set([`${spawn.x},${spawn.y}`])
    for (const [x, y] of queue) {
      for (const [a, b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
        if (!walkable(a, b) || reached.has(`${a},${b}`)) continue
        reached.add(`${a},${b}`)
        queue.push([a,b])
      }
    }
    for (const target of expected) {
      const site = targets.find(t => isDeepStrictEqual(t.target, target))
      assert(site && reached.has(`${Math.round(site.x)},${Math.round(site.y)}`), `${id}: ${JSON.stringify(target)}`)
    }
    return { id, targets, props, tiles: reached.size }
  })
}

function choose(target: Target, action: Action) {
  send({ type: 'interact', target })
  const option = state().dialogue?.options.find(o => isDeepStrictEqual(o.action, action))
  assert(option, `Missing ${JSON.stringify(action)} at ${JSON.stringify(target)}`)
  send(option.action)
}

function go(id: string) {
  const start = districts.findIndex(d => d.id === player().districtId)
  const end = districts.findIndex(d => d.id === id)
  assert(start >= 0 && end >= 0 && state().unlocked.includes(id), `Cannot reach ${id}`)
  for (let i = start; i !== end;) {
    i += Math.sign(end - i)
    const districtId = districts[i].id
    choose({ kind: 'exit', id: districtId }, { type: 'travel', districtId, mode: 'road' })
    assert.equal(player().districtId, districtId)
    assert.equal(player().position, null)
  }
}

const replies = { choice: 0, typed: 0, retries: 0, phonetic: '' }
function phoneticReply(l: Lesson) {
  const word = (s: string) => clean(s.replace(/\p{P}/gu, ''))
  const canonical = word(l.answers[0])
  const accepted = l.answers.map(word)
  if (canonical === 'mersi') return accepted.includes('merci') ? 'mer ci' : 'merci'
  if (canonical === 'bonzur' || canonical === 'bonzour') return accepted.includes('bonjour') ? 'bon jour' : 'bonjour'
}

function answer(l: Lesson, retry: boolean) {
  assert.equal(state().dialogue?.lesson?.id, l.id)
  const canonical = l.answers[0]
  if (retry) {
    const xp = player().xp
    const step = save().campaign.step
    const wrong = l.choices?.find(c => c !== canonical) ?? 'zzz'
    send({ type: 'answer', answer: wrong })
    assert.equal(state().dialogue?.feedback?.correct, false, l.id)
    assert.equal(player().xp, xp)
    assert.equal(save().campaign.step, step, l.id)
    send({ type: 'continue' })
    assert.equal(state().dialogue?.lesson?.id, l.id)
    replies.retries++
  }
  let answer = l.id.startsWith('greet-') ? 'Bonzour!' : canonical
  if (l.choices) replies.choice++
  else {
    replies.typed++
    const variant = phoneticReply(l)
    if (!replies.phonetic && variant) {
      answer = variant
      replies.phonetic = `${answer} → ${canonical}`
    }
  }
  if (l.id === 'greet-mira') {
    // The dialogue resolver identifies the active quest by its shared objective.
    const combined = { ...state(), save: structuredClone(save()) }
    const reply = 'Bonzour, Mira! Mo apel Zoë.'
    gradeDialogue(combined, reply)
    assert.equal(combined.dialogue?.feedback?.correct, true)
    assert.equal(combined.dialogue?.feedback?.reply, reply)
    assert.equal(combined.dialogue?.feedback?.text, '“Bonzour! Mo apel Mira.” “Enn plezir, Zoë!”')
    assert.equal(combined.save.player.displayName, 'Zoë')
    evidence.combinedGreeting = combined.dialogue?.feedback
    continueDialogue(combined)
    assert.equal(combined.dialogue?.lesson?.id, 'radio-host')
  }
  if (l.id === 'introduce-mira') answer = 'Mo apel Zoë.'
  if (l.id === 'radio-mic') answer = 'Bonzour zot tou!'
  send({ type: 'answer', answer })
  assert.equal(state().dialogue?.feedback?.correct, true, `${l.id}: ${answer}`)
  assert.equal(state().dialogue?.feedback?.reply, answer)
  const { feedback: response, completion } = state().dialogue!
  const feedback = response!.text
  assert.equal(feedback, l.explanation.replaceAll('{name}', player().displayName ?? 'friend'), l.id)
  send({ type: 'continue' })
  return { reply: answer, feedback, completion }
}

function openStep({ districtId, target }: QuestStep) {
  const open = state().dialogue
  if (open && isDeepStrictEqual(open.target, target) && player().districtId === districtId) return
  if (open) send({ type: 'close' })
  go(districtId)
  send({ type: 'interact', target })
  assert(state().dialogue, `Missing dialogue at ${JSON.stringify(target)}`)
}

function introduce(next: QuestStep) {
  assert.equal(state().dialogue?.speaker, 'Lina')
  assert.equal(state().dialogue?.askName, true)
  send({ type: 'introduce', name: 'Zoë' })
  const welcome = state().dialogue
  assert(welcome && welcome.speaker === 'Lina' && welcome.text.includes('Zoë'))
  assert.deepEqual(state().objective, next)
  assert.equal(welcome.lesson?.id, 'lina-help')
  assert.equal(next.lesson?.answers[0], 'Mersi')
  assert.equal(player().name, 'Ari')
  assert.equal(player().displayName, 'Zoë')
  evidence.introduction = { profile: player().name, welcome: welcome.text }
}

function sideTask(id: string, index: number) {
  const dialogue = state().dialogue!
  const option = dialogue.options.find(o => o.action.type === 'side' && o.action.id === id)
  if (index === 0) {
    assert(option, `Missing voluntary start for ${id}`)
    assert.equal(save().questSteps[id] ?? 0, 0, id)
    if (id === 'coconuts') {
      assert.equal(dialogue.speaker, 'Mira')
      assert(residentTurns(dialogue)?.length, 'Mira can chat before the errand')
      evidence.sideOffer = { greeting: dialogue.text, option: option.label }
    }
  }
  if (option) send(option.action)
}

const storyOrder = [
  'hello thanks host invite mic', 'order bananas chilli mild caption',
  'where market turn beside correct-turn', 'borrow promise sequence bell privacy',
  'today forecast booking venue because', 'departure time second delay relay',
  'instrument demo yesterday consent mix signoff',
]

function resumeLegacy() {
  // Recreate the version 1 shape at the return to Dev, before partial turns existed.
  const { seed, player, season, visited, discovered, questSteps, completed, campaign, activities, spoken, practice } = save()
  records.set('creoland:profile:Ari', JSON.stringify({ version: 1, seed, player, season, visited, discovered,
    questSteps, completed, campaign, activities, spoken, practice }))
  game = createGame('Ari')
  assert.deepEqual(save().player, player)
  assert.deepEqual(save().questSteps, questSteps)
  assert.equal(state().objective?.lesson?.id, 'radio-caption')
  evidence.legacy = { name: player.displayName, questSteps, objective: state().objective?.objective }
}

function line(step: QuestStep) {
  const { speaker, text, lesson, storyTurn } = state().dialogue!
  assert(lesson && step.lesson, speaker)
  return { mainStep: step.lesson.id, speaker, text, id: lesson.id, opening: !!storyTurn, prompt: lesson.prompt,
    choices: lesson.choices, reply: lesson.answers[0], feedback: '' }
}

const meeting = /^(greet|introduce|hello)-/

function checkMeeting(turn: ReturnType<typeof line>, npc: string) {
  assert.equal(turn.id.replace(meeting, ''), npc)
  if (npc === 'dev') assert.equal(turn.id, 'greet-dev')
  if (!turn.id.startsWith('hello-')) assert(!turn.choices, turn.id)
  if (turn.id.startsWith('introduce-')) assert(turn.reply.includes('Zoë'), turn.id)
  if (turn.id.startsWith('greet-')) {
    assert.doesNotMatch(`${turn.text} ${turn.prompt}`, /\b(?:bonzo?ur|bonzoor|allo|alo)\b/i, turn.id)
  }
}

function openings(step: QuestStep, met: Set<string>) {
  const { target } = step
  assert(target.kind === 'npc' || target.kind === 'discovery')
  const first = target.kind === 'npc' && !met.has(target.id)
  if (target.kind === 'npc') met.add(target.id)
  const needsOpening = first && target.id !== 'lina'
  const speaker = npcs.find(n => n.id === target.id)?.name
  const before = save()
  const lines = []
  const seen = new Set<string>()
  while (state().dialogue?.storyTurn) {
    const turn = line(step)
    const lesson = state().dialogue!.lesson!
    assert(!seen.has(turn.id), `Repeated opening: ${turn.id}`)
    seen.add(turn.id)
    const introduction = turn.id === 'introduce-mira' && lines.at(-1)?.id === 'greet-mira'
    assert.equal(meeting.test(turn.id), needsOpening && (lines.length === 0 || introduction), turn.id)
    checkLesson(lesson)
    const mode = turn.choices ? 'choice' : 'type'
    assert.equal(lesson.mode, mode, turn.id)
    assert.deepEqual(state().dialogue?.target, target)
    assert.equal(turn.speaker, speaker)
    if (meeting.test(turn.id)) checkMeeting(turn, target.id)
    lines.push({ ...turn, ...answer(lesson, turn.id === 'greet-dev') })
    if (turn.id === 'greet-dev') {
      const permission = line(step)
      assert(permission.opening && permission.id !== turn.id)
      assert.match(`${permission.text} ${permission.prompt}`, /record|permission|anrezistr/i)
      send({ type: 'close' })
      resume()
      openStep(step)
      assert.deepEqual(line(step), permission)
      evidence.devResume = { retried: turn.id, resumed: permission.id, objective: state().objective?.objective }
    }
    assert.deepEqual(state().objective, step)
    assert.deepEqual(save().questSteps, before.questSteps)
    assert.deepEqual(save().completed, before.completed)
    assert.deepEqual(player(), before.player)
  }
  if (needsOpening) assert(lines.length, `Missing first meeting: ${target.id}`)
  if (step.lesson?.id === 'radio-thanks') assert.deepEqual(lines.map(t => t.id), ['lina-help'])
  if (step.lesson?.id === 'radio-host') assert.deepEqual(lines.map(t => t.id), ['greet-mira', 'introduce-mira'])
  if (step.lesson?.id === 'radio-order') {
    assert.deepEqual(lines.map(t => t.id), ['greet-dev', 'dev-permission', 'dev-help'])
    assert.match(lines[2].text, /\bkoudme\b|\bed mwa\b/i)
  }
  assert.deepEqual(state().dialogue?.target, target)
  if (target.kind === 'npc') assert.equal(state().dialogue?.speaker, speaker)
  if (step.lesson?.id !== 'radio-hello') assert.equal(player().displayName, 'Zoë')
  return lines
}

function story() {
  assert.deepEqual(districts.map(d => d.kind), [...Array(5).fill('village'), 'town', 'city'])
  assert.deepEqual(state().unlocked, [districts[0].id])
  send({ type: 'interact', target: { kind: 'exit', id: districts[1].id } })
  assert.equal(state().dialogue?.options.length, 0)
  send({ type: 'close' })
  send({ type: 'travel', mode: 'road', districtId: districts[1].id })
  assert.equal(player().districtId, districts[0].id)
  const main = quests.filter(q => q.kind === 'main')
  const side = quests.filter(q => q.kind === 'side')
  assert.deepEqual(main.map(q => q.id), ['invitation', 'lunch', 'route', 'echo', 'rain', 'transfer', 'live'])
  const original = 'coconuts water prices rhythm heron basket parking trees tea lights alouda passenger trader encore'.split(' ')
  for (const id of original) assert(side.some(q => q.id === id), id)
  const pacing = []
  const met = new Set<string>()
  const transcript: ReturnType<typeof line>[] = []
  evidence.transcript = transcript
  const handoffs: { to: string; cue: string; greeting: string }[] = []
  for (const quest of [...main, ...side]) {
    // Exercise services before a new sponsor can share the mechanic or shop.
    if (quest.id === 'live') check('services', services)
    const xp = player().xp
    let previous = ''
    for (const [index, step] of quest.steps.entries()) {
      if (step.lesson?.id === 'radio-caption') resumeLegacy()
      const alreadyApplied = !step.lesson && state().dialogue && save().questSteps[quest.id] === index + 1
      if (quest.kind === 'main' && !alreadyApplied) assert.deepEqual(state().objective, step)
      openStep(step)
      if (quest.kind === 'side') sideTask(quest.id, index)
      const opening = quest.kind === 'main' ? openings(step, met) : []
      transcript.push(...opening)
      const dialogue = state().dialogue!
      if (quest.id === 'invitation' && ['Mira', 'Jo'].includes(dialogue.speaker) && !handoffs.some(h => h.to === dialogue.speaker)) {
        assert.match(previous, new RegExp(`\\b${dialogue.speaker}\\b`, 'i'))
        assert.deepEqual(step.target, { kind: 'npc', id: dialogue.speaker.toLowerCase() })
        const exchange = [...opening, line(step)].map(t => `${t.text} ${t.prompt} ${t.reply} ${t.feedback}`).join(' ')
        if (dialogue.speaker === 'Mira') {
          assert.match(previous, /\bMira\b[^”]*\bkoko\b/i)
          assert.match(previous, /\bbato\b/i)
          assert(opening.some(t => t.id === 'introduce-mira' && !t.choices && t.reply.includes('Zoë')))
          assert(exchange.includes('Zoë'))
          assert.match(exchange, /boat|bato/i)
          assert.match(dialogue.lesson!.answers[0], /\brepar\s+bato\b/i)
        } else {
          assert.deepEqual(quest.steps[index - 1].target, { kind: 'npc', id: 'mira' })
          assert.match(previous, /\bJo\b[^”]*\brepar\s+bato\b/i)
          assert.match(exchange, /hammer|marto/i)
          assert.match(dialogue.lesson!.answers[0], /\bvinn\s+(?:ar|avek)\s+mwa\b/i)
        }
        handoffs.push({ to: dialogue.speaker, cue: previous, greeting: exchange })
      }
      previous = dialogue.text
      if (step.lesson) {
        if (quest.id === 'invitation' && index === 0) assert.equal(step.lesson.answers[0], 'Bonzour!')
        checkLesson(step.lesson)
        const first = step.lesson.choices ? replies.choice === 0 : replies.typed === 0
        const mainLine = quest.kind === 'main' ? line(step) : null
        const before = player()
        const result = answer(step.lesson, first)
        if (mainLine) {
          transcript.push({ ...mainLine, ...result })
          const reward = index === quest.steps.length - 1 ? quest.reward : { xp: 0, coins: 0 }
          if (reward.xp) assert(result.completion?.includes(`+${reward.xp} XP`), mainLine.id)
          assert.equal(player().xp, before.xp + reward.xp, mainLine.id)
          assert.equal(player().coins, before.coins + reward.coins, mainLine.id)
          if (reward.itemId) assert.equal(player().inventory[reward.itemId], (before.inventory[reward.itemId] ?? 0) + 1)
        }
        previous += ` ${result.feedback}`
      } else if (state().dialogue) send({ type: 'continue' })
      if (quest.id === 'invitation' && index === 0) introduce(quest.steps[1])
      if (quest.id === 'invitation' && index === 1) {
        resume()
        assert.equal(player().displayName, 'Zoë')
        assert.equal(player().name, 'Ari')
      }
      const next = quest.steps[index + 1]
      const advanced = next && !next.lesson && state().dialogue?.branch?.id === quest.id
        && isDeepStrictEqual(state().dialogue?.target, next.target)
      const expected = index + 1 + Number(Boolean(advanced))
      assert.equal(save().questSteps[quest.id], expected, `${quest.id} step ${index}`)
    }
    if (state().dialogue) send({ type: 'close' })
    assert(save().completed.includes(quest.id))
    assert(player().xp >= xp + quest.reward.xp && quest.reward.xp > 0)
    assert.deepEqual(state().unlocked, districts.filter(d => d.minXp <= player().xp).map(d => d.id))
    pacing.push({ quest: quest.id, xp: player().xp, open: state().unlocked.length })
  }
  assert(state().finished && save().campaign.adventure)
  assert.equal(save().visited.length, 7)
  assert(save().discovered.length && Object.keys(player().inventory).length)
  assert.equal(seasons.size, 2)
  assert(replies.choice && replies.typed && replies.phonetic)
  assert.deepEqual(handoffs.map(h => h.to), ['Mira', 'Jo'])
  assert.equal(met.size, 19)
  assert.deepEqual(transcript.filter(t => !t.opening).map(t => t.id), storyOrder.join(' ').split(' ').map(id => `radio-${id}`))
  const recall = transcript.filter(t => !t.choices && !meeting.test(t.id))
  evidence.recall = recall.map(({ mainStep, id, reply }) => ({ mainStep, id, reply }))
  for (const [id, cue] of [['radio-market', /bazar/i], ['radio-correct-turn', /gos/i], ['radio-relay', /\bbis\b/i]] as const) {
    assert(recall.some(t => t.mainStep === id && cue.test(t.reply)), `Typed recall: ${id}`)
  }
  evidence.story = { pacing, handoffs, replies: { ...replies }, seasons: [...seasons] }
}

function residentChats() {
  const chats = npcs.map(({ id, name, greeting }) => {
    const turns = residentTurns({ speaker: name, text: greeting, options: [] })
    assert(greeting.trim() && turns && new Set(turns.map(exchange)).size >= 5, `${id}: missing chat turns`)
    const topic = turns[0].topic
    assert.equal(topic, residentTopics[id], id)
    assert(turns.every(turn => turn.topic === topic), `${id}: mixed chat topics`)
    const roles = turns.filter(t => residentContexts[t.id]).map(t => ({ lesson: t.id, context: residentContexts[t.id] }))
    return { id, topic, turns: turns.length, roles }
  })
  const distinctTopics = new Set(chats.map(chat => clean(chat.topic))).size
  evidence.residentChats = { distinctTopics, chats }
  assert.equal(chats.length, 112)
  assert.equal(distinctTopics, 112)
}

function cast() {
  assert.equal(npcs.length, 112)
  assert.equal(new Set(npcs.map(n => n.id)).size, 112)
  assert.equal(new Set(npcs.map(n => clean(n.name))).size, 112)
  assert.deepEqual(npcs.map(n => n.sprite).sort((a, b) => a - b), Array.from({ length: 112 }, (_, i) => i))
  const greetings = []
  const busy = state().objective?.target
  for (const { id } of districts) {
    const locals = npcs.filter(n => n.districtId === id)
    assert.equal(locals.length, 16, id)
    const resident = locals.find(n => n.role === 'resident' && n.sprite >= 28 && !(busy?.kind === 'npc' && busy.id === n.id))
    assert(resident, id)
    go(id)
    send({ type: 'interact', target: { kind: 'npc', id: resident.id } })
    const dialogue = state().dialogue
    assert.equal(dialogue?.speaker, resident.name)
    assert(dialogue && dialogue.text === resident.greeting.replaceAll('{name}', 'Zoë') && residentTurns(dialogue), resident.id)
    greetings.push({ district: id, id: resident.id, sprite: resident.sprite, text: dialogue.text })
    send({ type: 'close' })
  }
  evidence.cast = { uniqueResidents: npcs.length, greetings }
}

function services() {
  const mechanic = npcs.find(n => n.role === 'bike')!
  const target = { kind: 'npc', id: mechanic.id } as const
  go(mechanic.districtId)
  const funds = player().coins
  choose(target, { type: 'bike', mode: 'borrow' })
  assert.equal(player().bicycle, 'borrowed')
  assert(player().riding && player().coins === funds)
  choose(target, { type: 'bike', mode: 'return' })
  assert.equal(player().bicycle, 'none')
  choose(target, { type: 'bike', mode: 'buy' })
  assert.equal(player().bicycle, 'owned')
  assert(player().riding && player().coins === funds - 120)
  go(districts.at(-1)!.id)
  const coins = player().coins
  const districtId = districts[0].id
  choose({ kind: 'bus' }, { type: 'travel', mode: 'bus', districtId })
  assert.equal(player().districtId, districtId)
  assert.equal(player().coins, coins - 3)
  const merchant = npcs.find(n => n.role === 'merchant' && n.districtId === districtId)!
  const food = items.find(i => i.kind === 'food' && i.price)!
  const quantity = player().inventory[food.id] ?? 0
  choose({ kind: 'npc', id: merchant.id }, { type: 'buy', itemId: food.id })
  assert.equal(player().inventory[food.id], quantity + 1)
  assert.equal(player().coins, coins - 3 - food.price!)
  send({ type: 'use', itemId: food.id })
  assert.equal(player().inventory[food.id] ?? 0, quantity)
  assert(player().boostUntil > Date.now() && state().notice)
  const tool = items.find(i => i.kind === 'tool' && player().inventory[i.id])!
  send({ type: 'use', itemId: tool.id })
  assert.equal(state().notice, tool.description)
  evidence.services = { bicycle: player().bicycle, busTo: districtId, consumed: food.name, used: tool.name }
}

function study() {
  const l = practice[0]
  for (const correct of [false, true]) send({ type: 'study', lessonId: l.id, correct })
  send({ type: 'miniGame' })
  send({ type: 'miniGame' })
  send({ type: 'spoken' })
  send({ type: 'activity', ms: 1250 })
  send({ type: 'position', position: buildLayout(content, player().districtId, save().seed).spawn })
  resume()
  const { activities, spoken, practice: progress, campaign } = save()
  assert.equal(activities, 2)
  assert.equal(spoken, 1)
  assert.equal(progress[l.topic].attempts, 2)
  assert.equal(progress[l.topic].correct, 1)
  assert.equal(campaign.activeMs, 1250)
  evidence.study = { activities, spoken, progress, injectedActivityMs: campaign.activeMs }
}

function checkCrew(lesson: Lesson) {
  const { choices, answers, id } = lesson
  assert(choices && choices.length >= 2 && choices.includes(answers[0]), id)
  assert(choices.every(c => c.trim()), id)
  assert.equal(new Set(choices.map(clean)).size, choices.length, id)
}

function adventure() {
  const current = save().campaign.adventure!
  const xp = player().xp
  const firstGrade = current.steps.findIndex(step => step.lesson && !step.lesson.id.startsWith('crew-'))
  assert(firstGrade >= 2)
  assert(current.steps.slice(0, 2).every(step => !step.lesson && step.target.kind === 'npc'))
  assert.deepEqual(current.steps[0].target, current.steps[1].target)
  assert.equal(current.steps.at(-1)?.target.kind, 'discovery')
  const crew: string[] = []
  let languageGrades = 0
  let retried: string | undefined
  for (const [i, step] of current.steps.entries()) {
    if (i === firstGrade) resume()
    // Opening a non-lesson turn applies its interaction immediately.
    if (!step.lesson && state().dialogue && save().campaign.step === i + 1) {
      assert.deepEqual(state().dialogue?.target, step.target)
    } else {
      assert.equal(state().objective?.objective, step.objective)
      assert.deepEqual(state().objective?.target, step.target)
    }
    openStep(step)
    const campaignOption = state().dialogue?.options.find(o => o.action.type === 'campaign')
    if (campaignOption) send(campaignOption.action)
    if (step.lesson?.id.startsWith('crew-')) {
      checkCrew(step.lesson)
      const before = save().campaign
      answer(step.lesson, crew.length === 0)
      assert(save().campaign.step > i, step.lesson.id)
      assert.deepEqual(save().campaign.mastery, before.mastery)
      crew.push(step.lesson.id)
    } else if (step.lesson) {
      const entry = lessons.get(step.lesson.id)!
      const previous = save().campaign.mastery[entry.skill]
      answer(step.lesson, !retried)
      const progress = save().campaign.mastery[entry.skill]
      const attempts = retried ? 1 : 2
      assert.equal(progress.attempts, (previous?.attempts ?? 0) + attempts)
      assert.equal(progress.correct, (previous?.correct ?? 0) + 1)
      assert(progress.streak > 0 && progress.dueTurn > 0)
      retried ??= entry.id
      languageGrades++
    } else send({ type: 'continue' })
  }
  assert.equal(crew.length, 2)
  assert(languageGrades >= 13)
  assert(retried && state().finished && state().objective)
  assert.equal(save().campaign.completed, 1)
  assert(save().campaign.adventure!.steps.some(s => s.lesson?.id === retried), 'Next job recalls missed line')
  assert(player().xp >= xp + current.reward.xp)
  resume()
  evidence.firstAdventure = { title: current.title, languageGrades, crew, retriedCrew: crew[0],
    recalled: retried, mastery: save().campaign.mastery, next: state().objective }
}

function schedule() {
  const seed = 17, count = 184_320
  const keys = new Set<string>(), outcomes = new Set<string>(), briefs = new Set<string>()
  function key({ team, outcome, job, role, change }: ReturnType<typeof assignment>) {
    return JSON.stringify([team.name, outcome, job, role.name, change.name])
  }
  for (let i = 0; i < count; i++) {
    const entry = assignment(i, seed)
    keys.add(key(entry))
    outcomes.add(entry.outcome)
    briefs.add(entry.job)
  }
  const repeatsAtBoundary = key(assignment(count, seed)) === key(assignment(0, seed))
  evidence.schedule = { seed, combinations: keys.size, outcomes: outcomes.size, reusedBriefs: briefs.size, repeatsAtBoundary }
  assert.equal(keys.size, count)
  assert.equal(outcomes.size, 240)
  assert(repeatsAtBoundary)
  evidence.capacity = { targetActiveHours: 1440, measuredHumanHours: null,
    requiredActiveSecondsPerJob: 1440 * 3600 / count,
    limitation: 'Schedule combinations reuse briefs, decisions and language. Projections assume 13 Kreol replies per job and exclude crew decisions, travel, inspections and retries.',
    rates: [2, 3, 5].map(secondsPerReply => ({ secondsPerReply, projectedHours: count * 13 * secondsPerReply / 3600 })) }
}

function sample() {
  const context = { content, seed: save().seed, unlocked: state().unlocked, districtId: player().districtId }
  let run = save().campaign
  const start = run.completed
  const count = 2048
  const sequences = new Set<string>(), exchanges = new Set<string>(), locations = new Set<string>()
  const plans = new Set<string>()
  const modes = new Set<string>(), levels = new Set<number>(), topics = new Set<string>()
  const examples = []
  let steps = 0, languageGrades = 0, crewDecisions = 0
  for (let i = 0; i < count; i++) {
    const job = run.adventure!
    assert(job.steps.length > 1 && job.steps.length <= 256, job.title)
    const replies: string[] = []
    const crew: string[] = []
    if ([0, count/2, count-1].includes(i)) examples.push({ number: run.completed + 1, title: job.title,
      tasks: job.steps.map(s => [s.districtId, s.objective, s.lesson?.prompt]) })
    for (const [index, step] of job.steps.entries()) {
      const { target, districtId, lesson } = step
      assert.equal(run.step, index)
      assert(target.kind === 'npc' || target.kind === 'discovery')
      const sites = target.kind === 'npc' ? npcs : discoveries
      assert(sites.some(s => s.id === target.id && s.districtId === districtId), job.title)
      context.districtId = districtId
      locations.add(districtId)
      steps++
      const planning = lesson?.id.startsWith('crew-')
      if (lesson && planning) {
        checkCrew(lesson)
        crew.push(clean(lesson.answers[0]))
        crewDecisions++
      } else if (lesson) {
        const entry = lessons.get(lesson.id)
        assert(entry, lesson.id)
        assert.equal(lesson.answers[0], entry.answers[0], lesson.id)
        assert.equal(lesson.prompt, entry.prompt, lesson.id)
        exchanges.add(exchange(entry))
        replies.push(clean(entry.answers[0]))
        modes.add(entry.mode!)
        levels.add(entry.level)
        topics.add(entry.topic)
        languageGrades++
      }
      const event = lesson ? { type: 'answer', lessonId: lesson.id, correct: true } as const
        : { type: 'interact', target } as const
      const result = campaign.advance(run, event, context)
      if (planning) assert.deepEqual(result.state.mastery, run.mastery, lesson?.id)
      else if (lesson) {
        const skill = lessons.get(lesson.id)!.skill
        assert.equal(result.state.mastery[skill]?.correct, (run.mastery[skill]?.correct ?? 0) + 1, lesson.id)
      }
      if (index === job.steps.length - 1) assert.deepEqual(result.reward, job.reward)
      else assert.equal(result.reward, undefined)
      run = result.state
    }
    assert(replies.length >= 13, job.title)
    assert.equal(crew.length, 2, job.title)
    plans.add(JSON.stringify(crew))
    sequences.add(JSON.stringify(replies))
    assert.equal(run.completed, start + i + 1)
    if (i % 128 === 0) assert(campaign.valid(run), job.title)
  }
  evidence.sample = { seed: context.seed, from: start + 1, count, steps, languageGrades, distinctExchanges: exchanges.size,
    crewDecisions, distinctCrewAnswerPairs: plans.size, distinctOrderedAnswers: sequences.size,
    topics: topics.size, modes: [...modes], levels: [...levels],
    districts: [...locations], milestones: run.milestones.slice(-5), examples }
  assert(run.adventure && run.milestones.length && campaign.valid(run))
  assert.equal(run.activeMs, save().campaign.activeMs)
  assert.equal(locations.size, 7)
  assert(levels.has(1) && levels.has(5) && modes.size === 4)
  assert(sequences.size > count / 2, 'Repeated answer sequences dominate the sample')
}

function profiles() {
  const original = layout(save().seed)
  const second = createGame('Bo')
  const other = second.getSnapshot().save
  assert.notEqual(other.seed, save().seed)
  assert.equal(other.player.xp, 0)
  assert.deepEqual(other.completed, [])
  assert.deepEqual(other.practice, {})
  assert.deepEqual(listProfiles(), ['Ari', 'Bo'])
  second.dispatch({ type: 'interact', target: { kind: 'npc', id: 'lina' } })
  second.dispatch({ type: 'answer', answer: second.getSnapshot().dialogue!.lesson!.answers[0] })
  second.dispatch({ type: 'continue' })
  assert(second.getSnapshot().dialogue?.askName)
  second.dispatch({ type: 'close' })
  const returned = createGame('Bo')
  const meetMira = { type: 'interact', target: { kind: 'npc', id: 'mira' } } as const
  returned.dispatch(meetMira)
  assert.equal(returned.getSnapshot().dialogue?.askName, true)
  const deferredIntroduction = returned.getSnapshot().dialogue?.text
  assert.equal(deferredIntroduction, 'Mo apel Mira. Kouma ou apele?')
  returned.dispatch({ type: 'introduce', name: 'Zoë' })
  const reloaded = createGame('Bo')
  const snapshot = () => reloaded.getSnapshot()
  assert.equal(snapshot().save.player.displayName, 'Zoë')
  assert.equal(snapshot().save.nameExchanges?.mira, 'exchanged')
  reloaded.dispatch({ type: 'interact', target: { kind: 'npc', id: 'lina' } })
  for (const [id, answer] of [['lina-help', 'Wi!'], ['radio-thanks', 'Mersi']]) {
    assert.equal(snapshot().dialogue?.lesson?.id, id)
    reloaded.dispatch({ type: 'answer', answer })
    assert.equal(snapshot().dialogue?.feedback?.correct, true, id)
    reloaded.dispatch({ type: 'continue' })
  }
  reloaded.dispatch(meetMira)
  assert.equal(snapshot().dialogue?.lesson?.id, 'greet-mira')
  reloaded.dispatch({ type: 'answer', answer: 'Bonzour!' })
  const greeting = snapshot().dialogue?.feedback?.text
  assert.equal(greeting, '“Alo!”')
  reloaded.dispatch({ type: 'continue' })
  const next = snapshot().dialogue?.lesson?.id
  assert.equal(next, 'radio-host')
  assert.notDeepEqual(layout(other.seed).map(d => d.props), original.map(d => d.props))
  resume()
  assert.deepEqual(layout(save().seed), original)
  evidence.profiles = { seeds: [save().seed, other.seed], deferredIntroduction,
    afterReload: { name: snapshot().save.player.displayName, greeting, next },
    layouts: original.map(d => ({ id: d.id, reachableSites: d.targets.length, tiles: d.tiles })) }
}

function check(name: string, exercise: () => void) {
  try {
    exercise()
    console.log(`${name}: passed`)
  } catch (error) {
    evidence[name + 'Failure'] = String(error)
    console.error(name, error)
    process.exitCode = 1
  }
}
check('catalogue', catalogue)
check('residentChats', residentChats)
check('schedule', schedule)
check('journey', () => {
  story()
  check('cast', cast)
  check('study', study)
  check('profiles', profiles)
  check('adventure', adventure)
  if (save().campaign.step === 0) check('sample', sample)
})
const dir = process.env.GROUNDWORK_EVIDENCE_DIR
if (dir) writeFileSync(`${dir}/game.json`, JSON.stringify(evidence, null, 2))
