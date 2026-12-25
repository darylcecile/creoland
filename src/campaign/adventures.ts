import type { Adventure, CampaignContext, CampaignState, Lesson, Practice, QuestStep } from '../game/types'
import { changes, crewChoice, roles } from './fieldwork'
import { conversations, messages, recall, scriptLine } from './lessons'
import { portfolios } from './projects'

export const jobsPerRound = portfolios.length * 20 * 6

export function assignment(completed: number, seed: number) {
  const slot = (completed + seed) % portfolios.length
  const team = portfolios[slot]
  const visit = Math.floor(completed / portfolios.length)
  const phase = visit % team.jobs.length
  const project = (Math.floor(visit / team.jobs.length) + seed + slot) % team.outcomes.length
  const round = Math.floor(completed / jobsPerRound)
  // For any fixed project/job, the low digit visits all roles. Each carry
  // advances the constraint for that role, covering the full product once.
  const role = (round + project + phase + 2 * slot) % roles.length
  const change = (Math.floor(round / roles.length) + (role * 3 + slot + project * 3 + phase * 2) % 8
    + (phase >= 3 ? 8 : 0)) % changes.length
  return {
    team, phase, round, slot, visit, outcome: team.outcomes[project], job: team.jobs[phase],
    role: roles[role], change: changes[change],
  }
}

function randomDraw(seed: number, serial: number) {
  let cursor = seed ^ Math.imul(serial + 1, 0x9e3779b1)
  return () => {
    cursor = (cursor + 0x6d2b79f5) | 0
    let x = Math.imul(cursor ^ (cursor >>> 15), cursor | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return (x ^ (x >>> 14)) >>> 0
  }
}

interface Stop {
  id: string
  name: string
  districtId: string
  description?: string
}

function route(context: CampaignContext, slot: number, visit: number, draw: () => number, coaching: boolean) {
  const { content, unlocked, seed } = context
  const districts = content.districts.filter(d => unlocked.includes(d.id))
  const base = (seed + slot + Math.floor(visit / 6)) % districts.length
  const origin = districts[base]
  const others = districts.filter(d => d !== origin)
  const field = others.splice(draw() % others.length, 1)[0] ?? origin
  const finish = others[(draw() + Number(coaching)) % others.length] ?? origin
  const local = <T extends Stop>(all: T[], districtId: string, offset: number) => {
    const places = all.filter(place => place.districtId === districtId)
    return places[offset % places.length]
  }
  return {
    // Keep the same sponsor across the six commissions for one outcome.
    origin, field, finish,
    sponsor: local(content.npcs, origin.id, seed + Math.floor(visit / 6) + slot),
    board: local(content.discoveries, origin.id, draw()),
    partner: local(content.npcs, field.id, draw()),
    site: local(content.discoveries, field.id, draw()),
    receiver: local(content.npcs, finish.id, draw()),
    archive: local(content.discoveries, finish.id, draw()),
  }
}

function step(place: Stop, task: string, dialogue: string, lesson?: Lesson): QuestStep {
  const kind = place.description === undefined ? 'npc' : 'discovery'
  return {
    districtId: place.districtId, target: { kind, id: place.id },
    objective: `${place.name} · ${task}`, dialogue, lesson,
  }
}

const cues = {
  opening: 'Let’s act out',
  continuing: 'Role-play:',
  warmup: 'One line in character to warm up:',
  listener: 'Now let’s act out a listener’s script:',
  call: 'Let’s act out a call-in scene:',
  rehearsal: 'Let’s rehearse a scene together:',
  repeat: 'Let’s act out one last scene for listeners to repeat:',
}

// Older jobs saved the introduction as part of the dialogue. Keep the
// recorded clip order even if mastery has changed since the job started.
const previousCues = new Map([
  ['I’ll read opposite you. Our first script is', cues.opening],
  ['Our warm-up script is', cues.warmup],
  ['Now for a new role. A listener asked us to act out', cues.listener],
  ['The station wants a short call-in scene for listeners to answer:', cues.call],
  ['I’ll coach you through a rehearsal of', cues.rehearsal],
  ['We need one more example for listeners to repeat:', cues.repeat],
])

export function restoreScript(line: Practice, dialogue: string) {
  const [prefix] = dialogue.split(' “', 1)
  const cue = Object.values(cues).includes(prefix) ? prefix : previousCues.get(prefix)
  return scriptLine(line, cue ?? cues.continuing)
}

function scene(person: Stop, lines: Practice[], cue: string) {
  return lines.map((line, i) => {
    const position = `${line.topic} ${i + 1}/${lines.length}`
    const introduction = i === 0 ? cue : cues.continuing
    const caption = scriptLine(line, introduction)
    return step(person, position, caption, line)
  })
}

export function generate(state: CampaignState, context: CampaignContext): Adventure {
  const { completed } = state
  const id = `island-${context.seed}-${completed}`
  const { team, slot, phase, visit, outcome, job, role, change } = assignment(completed, context.seed)
  const draw = randomDraw(context.seed, completed)
  const coaching = state.recent.some(key => key.startsWith('?'))
  const { origin, field, finish, sponsor, board, partner, site, receiver, archive } = route(context, slot, visit, draw, coaching)
  const { main, visiting } = conversations(state, team.focus, outcome, context.seed, draw())
  const memory = recall(state, [...main, ...visiting], draw())
  const [request, revision] = messages(state, [...main, ...visiting, memory], role, change, draw())
  const first = role.plan(6 + draw() % 12)
  const second = change.plan(6 + draw() % 12)
  const greeting = phase === 0
    ? `Bonzour! I’m ${sponsor.name}. I’m sponsoring “${outcome}” for the ${team.name} team. Thanks for joining our radio crew.`
    : `Welcome back, {name}! We’re recording part ${phase + 1} of “${outcome}” for the ${team.name} team.`
  const review = coaching ? cues.rehearsal : cues.repeat
  const quiz = scene(receiver, [revision], cues.call)
  const replay = scene(receiver, [memory], review)
  const closing = coaching ? [...replay, ...quiz] : [...quiz, ...replay]
  const result = phase === 5 ? 'Ready for the community.' : phase === 2 ? 'Trial agreed.' : ''
  return {
    id,
    title: `${outcome} · ${phase + 1}/6 · ${role.name}`,
    steps: [
      step(sponsor, `Meet the sponsor of “${outcome}”`, greeting),
      step(sponsor, 'Hear the radio brief',
        `Today’s crew brief: ${job} Between updates, we’ll act out short scenes in Kreol for our listeners. I’ll play the other parts.`),
      ...scene(sponsor, main, cues.opening),
      step(sponsor, 'Find the crew log',
        `That’s our scene recorded. Please choose a plan in the crew log at ${board.name} in ${origin.name}.`),
      step(board, `Choose a crew plan: ${role.name}`, `At ${board.name}, ${sponsor.name} has left the crew log open for you.`,
        crewChoice(`${id}-role`, first, draw(), `Take the script to ${partner.name} in ${field.name} for the next recording.`)),
      step(partner, 'Meet your scene partner',
        `Hi, I’m ${partner.name}. Thanks for bringing the script from ${sponsor.name}. I’ll be your scene partner for this recording.`),
      ...scene(partner, [request], cues.warmup),
      ...scene(partner, visiting, cues.listener),
      step(partner, 'Get directions to the field report',
        `That’s a wrap, {name}. The crew needs a decision. My report is at ${site.name} in ${field.name}.`),
      step(site, `Resolve the update: ${change.name}`, `At ${site.name}, you find a field report from ${partner.name}: “${change.name}”.`,
        crewChoice(`${id}-change`, second, draw(), `Meet ${receiver.name} in ${finish.name} to record the last two clips.`)),
      step(receiver, 'Meet the producer',
        `Bonzour! I’m ${receiver.name}, today’s producer. We’ve got both recordings. I’ll play opposite you in two short scenes for the listener quiz.`),
      ...closing,
      step(receiver, 'Collect the finished programme',
        `The programme is ready, {name}. Please leave it in the drop box at ${archive.name} in ${finish.name} for ${sponsor.name}.`),
      step(archive, 'File the recording',
        `At ${archive.name}, you slip the recording into the drop box marked “${outcome}”. ${result}`.trim()),
    ],
    reward: { xp: 35 + phase * 5, coins: 12 + phase * 2 },
  }
}
