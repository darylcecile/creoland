import { practiceLines } from '../game/content/practiceLines'
import type { CampaignState, Practice } from '../game/types'
import type { Assignment } from './fieldwork'
import { practice } from './packs'

export const byId = new Map(practice.map(line => [line.id, line]))

// Keep the cast and setting in the pack. Some clips also need a fact
// from an earlier turn when they play alone or after a reload.
const leadIns: Record<string, string> = {
  'beginner-repeat': 'Your neighbour starts to share some news.',
  'beginner-basket-respect': 'You need permission to touch the basket handle.',
  'beginner-pen-duration': 'There’s a pen you can borrow.',
  'beginner-contact-reply': 'The organiser will text you.',
  'beginner-friends-meet': 'There’s talk of another game tomorrow.',
  'services-pharmacy-repeat': 'The pharmacist reads too quickly.',
  'services-parcel-speed': 'There are two delivery speeds.',
  'services-account-return': 'Your proof of address is at home.',
  'society-safety-4': 'There’s oil on the floor near a machine.',
  'society-leave-4': 'You need cover for Friday morning.',
  'society-leave-5': 'A colleague is considering a shift swap.',
  'society-delay-3': 'The van has broken down.',
  'society-teacher-2': 'You missed the last instruction.',
  'society-sport-4': 'Your co-commentator has just called a goal.',
}

export function scriptLine(line: Practice, cue: string) {
  const context = practiceLines[line.id]?.context ?? line.context
  return [cue, `“${line.topic}”.`, context, leadIns[line.id]].filter(Boolean).join(' ')
}

const topics = new Map<string, Practice[]>()
for (const line of practice) {
  const scene = topics.get(line.topic) ?? []
  scene.push(line)
  topics.set(line.topic, scene)
}

// Keep the authored order within a conversation. Start with simple scenes;
// once the full deck is open, every topic gets a turn even with perfect grades.
const scenes = [...topics.values()].sort((a, b) => a[0].level - b[0].level)
const decks = [1, 2, 3, 4, 5].map(level => scenes.filter(scene => scene.every(line => line.level <= level)))

// A project's subject can cross portfolio boundaries. For example, a radio
// report about fishing needs the same vocabulary as the lagoon team.
const subjects: [RegExp, RegExp][] = [
  [/fish|bait|boat/i, /fishing at dawn|tides|regatta|ship crafts/i],
  [/fruit|banana|vegetable/i, /fruit by ripeness|bazar|home garden|weights/i],
  [/dholl|piment|alouda|spice|recipe|meal|menu|lunch|picnic|kitchen|cooking/i, /dholl|pima|alouda|briyani|allergies|meal|food|picnic/i],
  [/shelter|cyclone|storm|rain/i, /shelter|cyclone|weather/i],
  [/bus|transfer|shuttle|connection|passenger|ticket/i, /tickets|bus connections|taxi|directions|map/i],
  [/cycle|bike|helmet|pedal|puncture|chain|pump/i, /bicycle|safety briefing|invoice|apprentice|emergency help/i],
  [/football|sport|stadium|league/i, /sports commentary|hobbies|making friends/i],
  [/story|portrait|memories|memory|childhood|memoir|album|photo/i, /telling a story|memory|grew up|family relations|permission/i],
  [/divali|lantern/i, /divali|flamboyant/i],
  [/sega|ravann|music|dance|concert|instrument|rehearsal/i, /séga|musician|radio announcement|compromise|regrets/i],
  [/language|greeting|word|glossary/i, /languages|greeting|proverbs|conversation/i],
  [/mangrove|reef|lagoon|tide|coral|snorkel|seagrass|turtle/i, /mangrove|coral|tides|snorkelling/i],
  [/forest|trail|tree|seed|bird|ridge|waterfall|hiker/i, /trail|forest|bird|waterfall|campsite|fruit bats/i],
  [/tea |harvest|grower|plant|garden/i, /growing|harvest|drought|garden/i],
  [/parcel|post|mail|delivery|pickup/i, /parcel|delay|misunderstandings/i],
  [/lost|luggage|key|return/i, /lost|luggage|returning|stolen/i],
  [/school|child|book|library|student/i, /child|school|teacher|library|exam/i],
  [/hospital|clinic/i, /hospital|appointment|symptoms|pharmacy/i],
  [/guest|host|arrival|homestay|welcome/i, /guesthouse|host|house tour|introducing/i],
  [/market|price|sale|budget|contract|order/i, /bazar|price|budget|change|stalls|invoice/i],
  [/litter|reusable|waste|cleanup|debris/i, /waste|clean-up|collection/i],
]

export function conversations(state: CampaignState, focus: RegExp, outcome: string, seed: number, draw: number) {
  const { completed, recent } = state
  const level = Math.min(5, 2 + Math.floor(completed / 12))
  const deck = decks[level - 1]
  // Move recurring visitors to a different portfolio on each lap.
  const visiting = deck[(seed + completed + Math.floor(completed / deck.length)) % deck.length]
  const available = deck.filter(scene => scene !== visiting && !recent.includes(scene[0].topic))
  const subject = subjects.find(([match]) => match.test(outcome))?.[1]
  const specific = available.filter(([line]) => subject?.test(line.topic))
  const related = available.filter(([line]) => focus.test(`${line.topic} ${line.context}`))
  let local = related.length ? related : available
  if (specific.length && Math.floor(completed / 12) % 3 === 0) local = specific
  const main = local[draw % local.length]
  return { main, visiting }
}

export function recall(state: CampaignState, skip: Practice[], draw: number): Practice {
  const missed = state.recent.find(key => key.startsWith('?'))
  const retry = missed && byId.get(missed.slice(1))
  if (retry && !skip.includes(retry)) return retry

  const pool = practice.filter(line => !skip.includes(line) && line.level <= 2 + Math.floor(state.completed / 12))
  let best = pool[draw % pool.length]
  let priority = -Infinity
  for (let offset = 0; offset < pool.length; offset++) {
    const line = pool[(offset + draw) % pool.length]
    const skill = state.mastery[line.skill]
    if (!skill || state.recent.includes(line.topic)) continue
    const overdue = state.turn - skill.dueTurn
    if (overdue >= 0 && overdue > priority) {
      best = line
      priority = overdue
    }
  }
  return best
}

const choices = practice.filter(line => line.choices?.length === 3 && line.mode === 'choice')

export function messages(state: CampaignState, skip: Practice[], role: Assignment, change: Assignment, draw: number) {
  const pool = choices.filter(line => !skip.includes(line) && line.level <= 2 + Math.floor(state.completed / 12))
  function choose(work: Assignment, exclude?: Practice) {
    const candidates = pool.filter(line => line !== exclude)
    const matched = candidates.filter(line => work.focus.test(`${line.topic} ${line.skill} ${line.prompt}`))
    const list = matched.length ? matched : candidates
    return list[draw % list.length]
  }
  const first = choose(role)
  const second = choose(change, first)
  return [first, second]
}

export function grade(state: CampaignState, line: Practice, correct: boolean) {
  const key = line.skill
  const previous = state.mastery[key]
  const turn = state.turn + 1
  const streak = correct ? (previous?.streak ?? 0) + 1 : 0
  const record = {
    attempts: (previous?.attempts ?? 0) + 1,
    correct: (previous?.correct ?? 0) + Number(correct),
    streak, dueTurn: turn + 2 ** Math.min(streak + 1, 8),
  }
  const recent = [...state.recent]
  const marker = `!${line.id}`
  if (!correct && !recent.includes(marker)) recent.push(marker)
  return { ...state, turn, mastery: { ...state.mastery, [key]: record }, recent: recent.slice(-32) }
}
