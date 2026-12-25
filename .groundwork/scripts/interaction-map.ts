import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { marketOrder } from '../../src/activities/Market'
import { activitySpeech, festivalPrompt, position, produce, replies, segaPrompt } from '../../src/activities/speech'
import { campaign } from '../../src/campaign'
import { generate, jobsPerRound } from '../../src/campaign/adventures'
import { changes, crewChoice, roles } from '../../src/campaign/fieldwork'
import { practice } from '../../src/campaign/packs'
import { portfolios } from '../../src/campaign/projects'
import { content, createGame } from '../../src/game'
import { storyOpenings } from '../../src/game/content/openings'
import { practiceLines, practiceTranslations } from '../../src/game/content/practiceLines'
import { residentContexts, residentTopics } from '../../src/game/content/residents'
import { residentResponses, residentTranslations } from '../../src/game/content/responses'
import { storyTranslations } from '../../src/game/content/translations'
import { sideTranslations } from '../../src/game/content/sideTranslations'
import { answer, chooseSide, continueDialogue, interact } from '../../src/game/dialogue'
import { progress } from '../../src/game/progress'
import { bicycle as bike, buy, directions, services, travel } from '../../src/game/services'
import type { GameState, Lesson, Player, QuestStep, Target } from '../../src/game/types'
import { variants } from '../../src/language/variants'
import { transferCandidates, transferScenarios } from '../../src/study/Transfer'
import { personalPrompts } from '../../src/ui/PersonalReply'
import { residentTurns } from '../../src/ui/ResidentChat'

const dir = process.env.GROUNDWORK_EVIDENCE_DIR
if (!dir) throw Error('GROUNDWORK_EVIDENCE_DIR is required')
const issues: string[] = []
function check(ok: unknown, message: string) { if (!ok) issues.push(message) }
function unique(label: string, values: (string | number)[], count = values.length) {
  const seen = new Set()
  for (const value of values) {
    check(value !== '' && !seen.has(value), `${label}: empty or duplicate ${value}`)
    seen.add(value)
  }
  check(values.length === count, `${label}: expected ${count}, found ${values.length}`)
}

const { districts, npcs, quests, discoveries, items } = content
const unlocked = districts.map(d => d.id)
const seed = 17
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {} } })
const initial = createGame('Map').getSnapshot()
function fixture(districtId: string): GameState {
  const state = structuredClone(initial)
  Object.assign(state.save.player, { districtId, displayName: '{name}', xp: districts.at(-1)!.minXp })
  state.save.seed = seed
  state.unlocked = unlocked
  return state
}

function actor({ target, districtId, objective }: QuestStep) {
  const places = target.kind === 'npc' ? npcs : discoveries
  const place = target.kind !== 'bus' && target.kind !== 'exit' && places.find(p => p.id === target.id)
  check(place && place.districtId === districtId, `${objective}: bad target ${JSON.stringify(target)} in ${districtId}`)
  return place ? place.name : 'Unresolved target'
}

// As in StoryLine, an explicit label can change the voice without changing the panel.
const translations: Record<string, string> = { ...residentTranslations, ...sideTranslations, ...storyTranslations }
function script(text: string, panel: string) {
  let cursor = 0
  return Array.from(text.matchAll(/“([^”]+)”[.,;:!?]*/g), match => {
    const before = text.slice(cursor, match.index).trim()
    const label = /(?:^|[.!?]\s+)([^.!?:“”]+):$/.exec(before)?.[1]
    cursor = match.index + match[0].length
    return { speaker: label ?? panel, text: match[1], meaning: translations[match[1]] }
  })
}

function spokenLine(id: string, partner?: string) {
  const override = practiceLines[id]
  if (!override) return
  return { ...override, speaker: override.speaker ?? partner, meaning: practiceTranslations[override.line] }
}

// These are the addressees in the recorded exercises. The panel stays with the resident.
const roleChanges: Record<string, { partner: string; addressedTo: string }> = {
  'home-birthday-wish': { partner: 'Nita', addressedTo: 'Lina' },
  'society-team-3': { partner: 'Rina', addressedTo: 'Lina' },
  'society-team-4': { partner: 'Rina', addressedTo: 'Ravi' },
  'intermediate-cycle-halfday': { partner: 'Ravi', addressedTo: 'Rental attendant' },
  'intermediate-cycle-deposit': { partner: 'Ravi', addressedTo: 'Rental attendant' },
}
const recipients: Record<string, string> = {
  'radio-mic': 'Radio listeners', 'radio-signoff': 'Radio listeners', 'radio-jar': 'Radio listeners',
  'radio-chilli': 'Dev', 'radio-delay': 'May', 'radio-mix': 'Leela', 'radio-cost': 'Sam',
  'radio-receipt': 'Receipt for Sara to sign',
}

function lessonData<T extends Lesson>(lesson: T, speaker?: string) {
  const { id, answers, choices, prompt, hint, explanation } = lesson
  check([id, prompt, hint, explanation, answers[0]].every(v => v?.trim()), `${id}: incomplete exchange`)
  if (choices) check(choices.includes(answers[0]), `${id}: missing correct option`)
  let accepted = choices ? answers.slice(0, 1) : answers
  if (speaker && id.startsWith('greet-')) {
    const greetings = answers.flatMap(a => [a, `${a} ${speaker}`])
    accepted = greetings.flatMap(a => [a, `${a} Mo apel {name}`])
  }
  if (id.startsWith('hello-')) accepted = answers.flatMap(reply => [reply, `${reply} Ek ou?`])
  if (id === 'beginner-mic-name') accepted = answers.flatMap(a => [a, `${a} {name}`])
  const spoken = spokenLine(id, speaker)
  return { ...lesson, prompt: spoken?.prompt ?? prompt, spoken, accepted, variants: variants[id] }
}

for (const id of Object.keys(practiceLines)) {
  const spoken = spokenLine(id)
  check(practice.some(t => t.id === id), `Unbound practice line: ${id}`)
  check(spoken?.line.trim() && spoken.meaning?.trim(), `${id}: missing spoken line or translation`)
}
unique('district', unlocked, 7)
unique('quest', quests.map(q => q.id))
unique('item', items.map(i => i.id))
unique('target', [...npcs, ...discoveries].map(n => n.id))
unique('portrait', npcs.map(n => n.sprite), 112)
unique('speaker', npcs.map(n => n.name), 112)
for (const place of [...npcs, ...discoveries]) check(unlocked.includes(place.districtId), `${place.id}: unknown district`)
for (const { id, reward } of [...quests, ...discoveries]) {
  if (reward.itemId) check(items.some(i => i.id === reward.itemId), `${id}: unknown reward ${reward.itemId}`)
}

for (const key of Object.keys(residentTopics)) check(npcs.some(n => n.id === key), `Unbound resident: ${key}`)
for (const key of new Set([...Object.keys(residentContexts), ...Object.keys(roleChanges)])) {
  const line = practice.find(l => l.id === key)
  const resident = npcs.find(n => residentTopics[n.id] === line?.topic)
  const change = roleChanges[key]
  check(line && resident && residentContexts[key]?.includes(resident.name) && change?.partner === resident.name,
    `${key}: check the resident, role and context for ${resident?.name}`)
  if (change && change.addressedTo !== 'Rental attendant') {
    check(line?.answers[0].includes(change.addressedTo), `${key}: expected a reply to ${change.addressedTo}`)
  }
}
const residents = npcs.map(npc => {
  const { id, name: speaker, greeting: text, districtId, role } = npc
  const target = { kind: 'npc', id } as const
  const chat = residentTurns({ speaker, text, target, options: [] }) ?? []
  const topic = chat[0]?.topic
  const lessons = chat.map(t => t.id)
  const byGreeting = residentTurns({ speaker, text, options: [] })
  const chatSpeaker = npcs.find(n => residentTopics[n.id] === topic)?.name
  check(topic && topic === residentTopics[id] && chatSpeaker === speaker && lessons.length >= 5 && chat.every(t => t.topic === topic), `${id}: invalid chat`)
  check(byGreeting?.[0]?.topic === topic, `${id}: greeting and target resolve differently`)
  const player = fixture(districtId).save.player
  const modes: Player['bicycle'][] = role === 'bike' ? ['none', 'borrowed', 'owned'] : ['none']
  const menus = modes.flatMap(bicycle => (bicycle === 'none' ? [false] : [false, true]).map(riding => {
    const options = services(role, { ...player, bicycle, riding })
    return { bicycle, riding, options: options.map(({ label, action }) => {
      const state = fixture(districtId)
      Object.assign(state.save.player, { bicycle, riding, coins: 1000 })
      state.dialogue = { target, speaker, text, options }
      if (action.type === 'buy') buy(state, action.itemId)
      if (action.type === 'bike') bike(state, action.mode)
      check(state.notice, `${id}: invalid service ${label}`)
      return { label, action, feedback: state.notice, next: 'Return to island' }
    }) }
  }))
  const branches = quests.flatMap(q => q.steps.flatMap((s, i) =>
    s.target.kind === 'npc' && s.target.id === id ? [`${q.id}:${i + 1}`] : []))
  const aliases = chat.map((turn, i) => ({ sequence: i + 1, speaker: chatSpeaker, lesson: turn.id,
    addressedTo: roleChanges[turn.id]?.addressedTo ?? practiceLines[turn.id]?.speaker ?? speaker,
    rolePlay: !!residentContexts[turn.id] || !!practiceLines[turn.id]?.speaker && practiceLines[turn.id].speaker !== speaker,
    context: practiceLines[turn.id]?.context ?? residentContexts[turn.id] ?? turn.context,
    spoken: spokenLine(turn.id, speaker), reaction: residentResponses[turn.id],
    reactionScript: script(residentResponses[turn.id] ?? '', speaker),
    next: lessons[i + 1] ?? 'Return to resident' }))
  return { ...npc, aliases, target, branches, topic, lessons,
    services: menus.filter(m => m.options.length), next: lessons[0] }
})
unique('resident topic', residents.map(r => r.topic), 112)
const chatTurns = residents.flatMap(r => r.aliases)
const chatIds = new Set(chatTurns.map(t => t.lesson))
const missing = chatTurns.filter(t => !t.reaction?.trim())
const unbound = Object.keys(residentResponses).filter(id => !chatIds.has(id))
for (const t of missing) issues.push(`${t.speaker}: missing or empty reaction for ${t.lesson}`)
for (const t of chatTurns) for (const quote of t.reactionScript) {
  check(quote.meaning?.trim(), `${t.lesson}: missing reaction translation for ${quote.text}`)
}
for (const id of unbound) issues.push(`Unbound resident reaction: ${id}`)
const reactions = {
  turns: chatTurns.length, mapped: chatTurns.length - missing.length, rows: Object.keys(residentResponses).length,
  distinct: new Set(chatTurns.map(t => t.reaction?.trim()).filter(Boolean)).size,
  missing: missing.map(t => t.lesson), unbound,
}
const reactionSummary = `${reactions.mapped}/${reactions.turns} resident turns have a reaction · ${reactions.distinct} distinct texts · ${reactions.rows} source rows · ${unbound.length} unbound`
const situations = new Map<string, { modelId: string; task: string; example: string; explanation: string }>()
const topics = [...new Set(practice.map(t => t.topic))].map(topic => {
  const chat = residents.find(r => r.topic === topic)
  const lines = practice.filter(t => t.topic === topic)
  if (chat) check(lines.map(t => t.id).join() === chat.lessons.join(), `${topic}: wrong chat order`)
  const first = lines[0].id
  const fixed = transferScenarios[first]
  const transfer = transferCandidates(lines).map(({ model, task }) => {
    const id = fixed ? `after:${first}` : `model:${model.id}`
    check(model.topic !== topic && task.trim() && model.answers[0]?.trim(), `${topic}: invalid situation ${id}`)
    if (fixed) check(model.id === fixed[0] && task === fixed[1], `${first}: incorrect transfer model or task`)
    situations.set(id, { modelId: model.id, task, example: model.answers[0], explanation: model.explanation })
    return id
  })
  return { topic, speaker: chat?.name ?? 'Study or assigned campaign partner', resident: chat?.id, transfer,
    turns: lines.map((line, i) => ({ sequence: i + 1, ...lessonData(line, chat?.name),
      context: practiceLines[line.id]?.context ?? line.context, reactionScript: chat?.aliases[i]?.reactionScript,
      residentContext: residentContexts[line.id] && chat?.aliases[i]?.context, addressedTo: chat?.aliases[i]?.addressedTo, reaction: chat?.aliases[i]?.reaction,
      next: lines[i + 1]?.id ?? 'Finish conversation' })) }
})
check(topics.length === 144 && practice.length === 722, `Found ${topics.length} topics and ${practice.length} lessons`)
for (const id of Object.keys(transferScenarios)) check(situations.has(`after:${id}`), `Unbound speaking situation: ${id}`)
const speaking = {
  instructions: 'After a study topic, open New situation · Optional speaking. One candidate is selected at random. Reply aloud, record privately if desired, then show or hide an example opening. No score. Close to return to the completed topic.',
  topics: topics.filter(t => t.transfer.length).length, fixed: Object.keys(transferScenarios).length,
  situations: Object.fromEntries(situations),
}

const main = quests.filter(q => q.kind === 'main')
function greetingPaths(state: GameState) {
  const lesson = state.dialogue?.lesson
  if (!lesson) return
  const paths: { when: string; reply: string; status?: 'known' | 'exchanged' }[] = []
  if (lesson.id.startsWith('hello-')) paths.push({
    when: 'Optionally add “Ek ou?” to any accepted wellbeing reply', reply: `${lesson.answers[0]} Ek ou?`,
  })
  if (lesson.id === 'greet-mira') paths.push(
    { when: 'Give your name with the greeting', reply: 'Bonzour, Mira! Mo apel {name}.' },
    { when: 'Mira has already told you her name', reply: 'Bonzour!', status: 'known' },
    { when: 'You introduced yourself to Mira after leaving Lina’s name prompt', reply: 'Bonzour!', status: 'exchanged' },
  )
  if (!paths.length) return
  return paths.map(path => {
    const branch = { ...state, save: structuredClone(state.save) }
    if (path.status) branch.save.nameExchanges = { mira: path.status }
    answer(branch, path.reply)
    const feedback = branch.dialogue?.feedback
    continueDialogue(branch)
    const next = branch.dialogue?.lesson?.id
    check(feedback?.correct && next, `Unresolved greeting: ${path.when}`)
    if (lesson.id.startsWith('hello-')) check(feedback?.text.startsWith('“Mo bien, mersi.”'), `${lesson.id}: missing answer to Ek ou?`)
    return { ...path, feedback: feedback?.text, next }
  })
}
const authored = practice.map(l => l.id)
const stepIds = new Set<string>()
const routes = quests.map(quest => {
  const { id, kind, steps, requires, reward, title } = quest
  const prior = kind === 'main' ? main.slice(0, main.indexOf(quest)) : main
  for (const key of requires) check(prior.some(q => q.id === key), `${id}: missing prerequisite ${key}`)
  const nextQuest = main[prior.length + 1]
  const finish = kind === 'side' ? 'Return to island' : nextQuest?.id ?? 'Campaign'
  const turns = steps.flatMap((step, i) => {
    const { target, districtId, objective, lesson } = step
    const speaker = actor(step)
    const key = lesson?.id ?? `${id}:${i + 1}`
    if (lesson) stepIds.add(key)
    const opening = storyOpenings[key] ?? []
    const personal = personalPrompts[key]
    const deferred = personal?.deferLastLine ? lesson?.explanation.match(/(?:\p{Lu}\p{L}*: )?“[^”]+”$/u)?.[0] : undefined
    if (personal?.deferLastLine) check(deferred, `${key}: missing final line after personal reply`)
    const exchanges = [...opening, { text: step.dialogue, lesson }].map((line, index) => {
      const state = fixture(districtId)
      if (key === 'radio-signoff') state.save.canonicalRadioGreeting = true
      state.save.completed = prior.map(q => q.id)
      state.save.questSteps = { [id]: i }
      if (index) state.save.storyOpening = { lessonId: key, next: index }
      Object.assign(state, progress(state.save))
      interact(state, target)
      if (kind === 'side') chooseSide(state, id)
      const panel = state.dialogue
      const turnId = line.lesson?.id ?? key
      check(panel?.speaker === speaker && panel?.branch?.id === id && panel?.lesson?.id === line.lesson?.id,
        `${turnId}: expected ${id}/${speaker}, got ${panel?.branch?.id}/${panel?.speaker}/${panel?.lesson?.id}`)
      if (line.lesson) authored.push(turnId)
      const resolved = panel?.lesson ?? line.lesson
      const greetings = greetingPaths(state)
      const visible = deferred && resolved?.id === key
        ? { ...resolved, explanation: resolved.explanation.slice(0, -deferred.length).trimEnd() } : resolved
      return { id: turnId, role: index < opening.length ? 'opening' : kind, context: panel?.text ?? line.text, greetings,
        lesson: visible && lessonData(visible, panel?.speaker), options: panel?.options }
    })
    if (key === 'radio-hello') {
      const state = fixture(districtId)
      delete state.save.player.displayName
      state.save.questSteps = { [id]: i + 1 }
      Object.assign(state, progress(state.save))
      interact(state, target)
      check(state.dialogue?.askName && state.dialogue.speaker === speaker, `${key}: missing name prompt`)
      exchanges.push({ id: 'display-name', role: 'introduction', context: state.dialogue?.text ?? '',
        options: [{ label: 'Mo apel {name} → Introduce myself (1–32 characters)', action: { type: 'introduce', name: '{name}' } }], lesson: undefined, greetings: undefined })
    }
    if (personal) {
      check(personal.examples.length && personal.response.kreol && personal.question, `${key}: incomplete follow-up`)
      exchanges.push({ id: `personal:${key}`, role: 'personal', context: personal.question, options: [], lesson: undefined, greetings: undefined })
    }
    return exchanges.map(turn => {
      const followUp = turn.role === 'personal' ? personal : undefined
      const recipient = target.kind === 'npc' ? speaker : 'Site task'
      const addressedTo = turn.lesson ? recipients[turn.id] ?? recipient : speaker
      const actions = followUp ? [
        ...followUp.examples.map(reply => ({ action: 'Choose example or type it and select Reply', reply, feedback: followUp.response })),
        { action: 'Type a different reply and select Reply', reply: 'Any non-empty text', feedback: followUp.customResponse ?? followUp.response },
      ] : []
      return { step: i + 1, districtId, target, speaker, objective, ...turn, addressedTo,
        script: script(turn.context, speaker), response: script(turn.lesson?.explanation ?? '', speaker),
        playback: turn.id === 'radio-signoff' ? 'The tape quotes “Bonzour zot tou!” for the approved greeting and its spelling aliases. Older saves and other greetings use the stage direction “Your recorded greeting plays.”' : undefined,
        followUp: followUp && { after: `Continue after ${key}`, meaning: followUp.meaning, starter: followUp.starter, actions,
          afterResponse: deferred, then: 'Continue' } }
    })
  })
  return { id, kind, title, requires, turns: turns.map((turn, i) => ({ sequence: i + 1, ...turn,
    next: turns[i + 1]?.id ?? finish })), reward }
})
unique('lesson', authored)
for (const key of [...Object.keys(storyOpenings), ...Object.keys(personalPrompts), ...Object.keys(recipients)]) check(stepIds.has(key), `Unbound turn: ${key}`)
for (const key of Object.keys(variants)) check(authored.includes(key), `Unbound variant: ${key}`)

const transport = districts.map(d => {
  function menu(target: Extract<Target, { kind: 'exit' | 'bus' }>, riding = false, xp = districts.at(-1)!.minXp) {
    const state = fixture(d.id)
    Object.assign(state.save.player, { riding, xp })
    state.unlocked = progress(state.save).unlocked
    const dialogue = directions(state, target)
    check(dialogue, `${d.id}: invalid route ${JSON.stringify(target)}`)
    const options = dialogue?.options.map(({ label, action }) => {
      const copy = structuredClone(state)
      if (action.type === 'travel') travel(copy, action)
      const next = copy.save.player.districtId
      check(action.type === 'travel' && next === action.districtId && next !== d.id, `${d.id}: bad destination ${label}`)
      return { label, action, next, feedback: copy.notice }
    })
    return { ...dialogue, options }
  }
  const bus = menu({ kind: 'bus' })
  check(bus.options?.length === districts.length - 1, `${d.id}: incomplete bus routes`)
  const roads = d.neighbours.map(id => {
    const target = { kind: 'exit', id } as const
    const other = districts.find(place => place.id === id)
    check(other?.neighbours.includes(d.id), `${d.id}: missing return road from ${id}`)
    return { target, walk: menu(target), ride: menu(target, true), locked: other && other.minXp > d.minXp && menu(target, false, d.minXp) }
  })
  return { ...d, bus, initialBus: menu({ kind: 'bus' }, false, d.minXp), roads }
})

const samples = [0, 12, 24, 36, 48, 60].map(completed => {
  const recent = completed === 12 ? [`?${practice[0].id}`] : []
  const job = generate({ ...campaign.initial(), completed, recent }, { seed, unlocked, content, districtId: unlocked[0] })
  const stops = new Set(job.steps.map(s => s.districtId))
  check(stops.size === 3, `${job.id}: expected three districts`)
  return { ...job, completed, recent, steps: job.steps.map((s, i) => {
    const speaker = actor(s)
    return { sequence: i + 1, speaker, ...s, lesson: s.lesson && lessonData(s.lesson, speaker),
      next: i + 1 < job.steps.length ? i + 2 : 'Reward and next commission' }
  }) }
})
const templates = {
  seed, jobsPerRound, combinations: jobsPerRound * roles.length * changes.length,
  schedule: 'Rotate portfolios. Each team keeps a sponsor for six jobs per outcome. Trial after job 3; release after job 6. Each tour rotates roles; each full role cycle rotates changes.',
  selection: 'Start at levels 1–2. Raise the ceiling every 12 jobs to 5. Prefer project or team topics, rotate visiting topics, preserve scene order. Match warm-up and quiz to role and change. Prefer missed then overdue material for recall. A referral changes the final district and puts rehearsal before quiz.',
  route: 'Sponsor → crew log → partner → field report → producer → archive. Retry errors in place. File the recording to earn the reward.',
  teams: portfolios.map(p => ({ ...p, focus: String(p.focus) })),
  decisions: [...roles, ...changes].map(({ name, focus, plan }, i) => {
    const role = i < roles.length
    const next = role ? 'Partner' : 'Producer'
    return { name, focus: String(focus), speaker: role ? 'Crew log' : 'Field report', next,
      cases: Array.from({ length: 12 }, (_, j) => ({ n: j + 6, ...lessonData(crewChoice(`${i}-${j}`, plan(j + 6), j, next)) })) }
  }), samples,
}

const festival = (['lamp', 'lanvlop', 'drapo', 'kado'] as const).flatMap(icon =>
  Array.from({ length: 9 }, (_, i) => ({ icon, prompt: festivalPrompt(icon, i), accepted: position(i, 1) })))
const kitchen = activitySpeech.filter(p => p.startsWith('Met dizef')).map(prompt => ({ prompt,
  accepted: prompt.slice(4, -1).split(', apre ') }))
const market = districts.map((_, level) => ({ level, ...marketOrder(seed, level) }))
check(kitchen.length === 20 && festival.every(f => activitySpeech.includes(f.prompt)), 'Missing activity prompts')
for (const order of market) for (const segment of order.segments) check(activitySpeech.includes(segment), `Missing order: ${segment}`)
const activities = {
  next: 'Correct → 10 XP and Rs 3 once per round → activity menu. Otherwise retry.', level: 'Open district count minus one',
  market: { role: 'Customer', options: produce, accepted: 'Match all counts within budget. Choose one alternative per line. No extras.',
    segments: activitySpeech.filter(s => /^(Donn mwa|ouswa|ek |silvouple)/.test(s)), samples: market, feedback: replies.market },
  kitchen: { role: 'Cook', options: [...new Set(kitchen.flatMap(k => k.accepted))], orders: kitchen, next: 'Flip the bowl', feedback: replies.kitchen },
  festival: { role: 'Decorator', options: 'Nine grid cells', orders: festival, next: 'Place 3 + floor(level/2) decorations in order', feedback: replies.festival },
  sega: { role: 'Musician', prompt: segaPrompt, options: ['ravann', 'maravann', 'triyang'],
    accepted: 'Echo three shuffled pads followed by one random hit per level.', feedback: replies.sega },
}

const map = {
  scope: 'Content and dialogue catalogue. Search by ID, speaker, topic or text. {name} is the saved display name. Resident aliases point to study lesson IDs and include the context used for that speaker. Generated routes are examples, not playthroughs.',
  grading: 'Choices use the first authored answer. Typed answers allow spelling matches. Greetings can include the speaker and an introduction. Personal examples also allow free text. A missed reply leads to a retry. Study grants XP and one coin on first completion.',
  issues, reactions, routes, residents, topics, speaking, discoveries, items, transport, activities, templates,
}

function outline(value: unknown, depth = 0): string {
  const pad = '  '.repeat(depth)
  if (Array.isArray(value) && value.every(v => typeof v !== 'object')) return value.join(' · ') || '—'
  if (!value || typeof value !== 'object') return String(value)
  return Object.entries(value).filter(([, v]) => v !== undefined).map(([key, v]) => {
    const label = Array.isArray(value) ? Number(key) + 1 : key
    return `\n${pad}- **${label}:** ${outline(v, depth + 1)}`
  }).join('')
}
const md = ['# Creoland interaction map', map.scope,
  `${main.length} main quests · ${routes.length - main.length} errands · ${residents.length} residents · ${topics.length} topics · ${practice.length} study lessons`,
  reactionSummary, `${Object.keys(practiceLines).length} practice lessons have a scripted line.`,
  '[Quests](#quests) · [Residents](#residents) · [Lessons](#lessons) · [Optional speaking](#optional-speaking) · [Discoveries](#discoveries) · [Transport](#transport) · [Activities](#activities) · [Campaign](#campaign)',
  map.grading, issues.length ? `**Review these references:**\n${issues.map(s => `- ${s}`).join('\n')}` : 'All catalogue references checked by this driver resolved.',
  '## Changes of role', 'The panel identifies the resident you meet. The reply can address someone else in the scene.']
for (const r of residents) for (const a of r.aliases.filter(a => a.rolePlay)) {
  md.push(`- **${r.name} → ${a.addressedTo}** (${a.lesson}). ${a.context}`)
}
function describe(l: ReturnType<typeof lessonData>) {
  const lines = [`- **${l.mode}:** ${l.prompt}`]
  if (l.spoken) lines.unshift(`- **${l.spoken.speaker ?? 'Scene partner'}:** ${l.spoken.line} (${l.spoken.meaning})`)
  if (l.speechText && l.mode === 'listen') lines.push(`- **Listen:** ${l.speechText}`)
  if (l.choices) lines.push(`- **Options:** ${l.choices.join(' / ')}`)
  lines.push(`- **Accepted:** ${l.accepted.join(' / ')}`, `- **Hint:** ${l.hint}`, `- **Feedback:** ${l.explanation}`)
  if (l.variants) lines.push(`- **Another way to say it:** ${l.variants.firstLabel}: ${l.variants.first} / ${l.variants.secondLabel}: ${l.variants.second} — ${l.variants.note}`)
  md.push(lines.join('\n'))
}
md.push('## Quests')
for (const q of routes) {
  md.push(`### ${q.title} · ${q.kind} · ${q.id}`, `Requires: ${q.requires.join(', ') || 'none'}.`)
  for (const t of q.turns) {
    md.push(`#### ${t.sequence}. ${t.speaker} · ${t.id} · ${t.districtId}`, `${t.objective}. ${t.context}`)
    if (t.playback) md.push(t.playback)
    const voices = [...t.script, ...t.response].filter(v => v.speaker !== t.speaker)
    if (voices.length) md.push(voices.map(v => `- **${v.speaker}:** ${v.text}`).join('\n'))
    if (t.lesson) {
      if (t.addressedTo !== t.speaker) md.push(`**Reply to:** ${t.addressedTo}`)
      describe(t.lesson)
    }
    if (t.options?.length) md.push(`Other actions: ${t.options.map(o => o.label).join(' / ')}`)
    if (t.followUp) {
      md.push(`${t.followUp.meaning} Start with **${t.followUp.starter}**`)
      for (const action of t.followUp.actions) md.push(`- ${action.action}: ${action.reply} → **${t.speaker}:** ${action.feedback.kreol} (${action.feedback.english})`)
      if (t.followUp.afterResponse) md.push(`After either response: ${t.followUp.afterResponse}`)
      md.push('Select **Continue**.')
    }
    md.push(`Next: ${t.next}.`)
    for (const path of t.greetings ?? []) md.push(`- ${path.when}: ${path.reply} → ${path.feedback} → ${path.next}`)
  }
  md.push(`**Reward:** ${q.reward.xp} XP · Rs ${q.reward.coins} · ${q.reward.itemId ?? 'no item'}`)
}
md.push('## Residents')
for (const r of residents) {
  md.push(`### ${r.name} · ${r.id} · ${r.districtId}`, r.greeting,
    `**${r.topic}:** ${r.lessons.join(' → ')}`, `Quest steps: ${r.branches.join(', ') || 'none'}.`)
  for (const menu of r.services) md.push(`- ${menu.bicycle}, riding: ${menu.riding}. ${menu.options.map(o => `${o.label} → ${o.feedback}`).join(' / ')}`)
}
md.push('## Lessons')
for (const topic of topics) {
  md.push(`### ${topic.topic} · ${topic.speaker}`)
  for (const t of topic.turns) {
    md.push(`#### ${t.sequence}. ${t.id} · Level ${t.level} · ${t.skill}`, t.context)
    if (t.residentContext) md.push(`**With ${topic.speaker}, address ${t.addressedTo}:** ${t.residentContext}`)
    describe(t)
    if (topic.resident) md.push(`**${topic.speaker} reacts:** ${t.reaction?.trim() || 'Missing reaction'}`)
    for (const quote of t.reactionScript ?? []) md.push(`- ${quote.speaker}: ${quote.meaning}`)
    md.push(`Next: ${t.next}.`)
  }
  if (topic.transfer.length) md.push(`**Optional speaking:** ${topic.transfer.join(', ')}`)
}
md.push('## Optional speaking', speaking.instructions,
  `${speaking.topics} topics · ${situations.size} situations · ${speaking.fixed} fixed prompts. Search for a situation ID to find the topics that offer it.`)
for (const [id, scenario] of situations) {
  md.push(`### ${id}`, scenario.task, `**Example (${scenario.modelId}):** ${scenario.example} — ${scenario.explanation}`)
}
md.push('## Discoveries', outline(discoveries), '## Items', outline(items), '## Transport', outline(transport),
  '## Activities', outline(activities), '## Campaign', templates.schedule, templates.selection, templates.route,
  `Seed ${seed}. ${templates.combinations} scheduled combinations. Each decision below shows all twelve input values.`, outline(templates.teams))
for (const decision of templates.decisions) {
  md.push(`### ${decision.speaker} · ${decision.name} → ${decision.next}`)
  for (const c of decision.cases) describe(c)
}
for (const job of samples) {
  md.push(`### ${job.title} · ${job.id}`)
  for (const step of job.steps) {
    md.push(`**${step.sequence}. ${step.speaker} (${step.districtId})** ${step.dialogue}`)
    if (step.lesson?.spoken) md.push(`${step.lesson.spoken.speaker}: ${step.lesson.spoken.line} (${step.lesson.spoken.meaning})`)
    if (step.lesson) md.push(`Lesson: ${step.lesson.id}. ${step.lesson.prompt} → ${step.lesson.answers[0]}`)
  }
}
writeFileSync(join(dir, 'interaction-map.json'), JSON.stringify(map, null, 2))
writeFileSync(join(dir, 'interaction-map.md'), md.join('\n\n'))
console.log(`${routes.length} quests, ${residents.length} residents, ${topics.length} topics, ${practice.length} practice lessons`)
console.log(reactionSummary)
if (issues.length) throw Error(issues.join('\n'))
