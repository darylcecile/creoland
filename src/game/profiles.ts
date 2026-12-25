import { campaign } from '../campaign'
import { content } from './content'
import { storyOpenings } from './content/openings'
import { progress, studyTopics } from './progress'
import type { Mastery, Player, Position, Save } from './types'

const prefix = 'creoland:profile:'

export function displayName(value: unknown) {
  if (typeof value !== 'string') return
  const name = value.trim().normalize('NFC')
  if (name && [...name].length <= 32 && !/\p{Cc}/u.test(name)) return name
}

export function listProfiles(): string[] {
  const names: string[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(prefix)) names.push(key.slice(prefix.length))
    }
  } catch {
    // Storage may be disabled. Opening a game reports this in saveError.
    return []
  }
  return names.sort()
}

function fresh(name: string): Save {
  const districtId = content.districts[0].id
  return {
    version: 1, seed: crypto.getRandomValues(new Uint32Array(1))[0],
    player: {
      name, districtId, position: null, xp: 0, coins: 20, inventory: {},
      bicycle: 'none', riding: false, boostUntil: 0,
    },
    season: 'dry', visited: [districtId], discovered: [], questSteps: {}, completed: [],
    campaign: campaign.initial(), activities: 0, spoken: 0, practice: {},
  }
}

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function validPosition(value: unknown): value is Position {
  return record(value) && Number.isFinite(value.x) && Number.isFinite(value.y)
    && ['left', 'right', 'up', 'down'].some(direction => direction === value.facing)
}

function validPlayer(player: unknown, name: string): player is Player {
  return record(player) && player.name === name && count(player.xp) && count(player.coins)
    && count(player.boostUntil) && (player.position === null || validPosition(player.position))
    && typeof player.riding === 'boolean'
    && (player.bicycle === 'owned' || player.bicycle === 'borrowed' || (player.bicycle === 'none' && !player.riding))
    && record(player.inventory) && Object.entries(player.inventory).every(([id, quantity]) =>
      count(quantity) && content.items.some(item => item.id === id))
}

function validMastery(value: unknown): value is Mastery {
  return record(value) && count(value.attempts) && count(value.correct) && count(value.streak)
    && count(value.dueTurn) && value.attempts >= value.correct && value.correct >= value.streak
}

function ids(value: unknown, entries: { id: string }[]): value is string[] {
  return Array.isArray(value) && new Set(value).size === value.length
    && value.every(id => entries.some(entry => entry.id === id))
}

function validSave(value: unknown, name: string): value is Save {
  if (!record(value) || value.version !== 1 || !count(value.seed) || value.seed > 0xffffffff) return false
  const { player, visited, completed, questSteps } = value
  if (!validPlayer(player, name) || !ids(visited, content.districts) || !visited.includes(player.districtId)) return false
  if (!ids(completed, content.quests) || !record(questSteps)) return false
  const district = content.districts.find(entry => entry.id === player.districtId)
  return !!district && district.minXp <= player.xp && ids(value.discovered, content.discoveries)
    && (value.season === 'dry' || value.season === 'wet')
    && count(value.activities) && count(value.spoken) && record(value.practice)
    && Object.values(value.practice).every(validMastery)
    && content.quests.every(quest => {
      const index = questSteps[quest.id] ?? 0
      return count(index) && index <= quest.steps.length && completed.includes(quest.id) === (index === quest.steps.length)
    }) && campaign.valid(value.campaign)
}

function decode(raw: string, name: string): Save | null {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (!record(value)) return null
  if (record(value.player) && 'displayName' in value.player) {
    value.player.displayName = displayName(value.player.displayName)
  }
  const save = { activities: 0, spoken: 0, practice: {}, ...value }
  // Keep the rest of the profile if lessons change or optional study data is damaged.
  if (record(save.practice)) {
    for (const [topic, mastery] of Object.entries(save.practice)) {
      if (!record(mastery)) continue
      if ('reviewTurns' in mastery) {
        const reviews = record(mastery.reviewTurns) ? mastery.reviewTurns : {}
        mastery.reviewTurns = Object.fromEntries(Object.entries(reviews).filter(([id, due]) =>
          studyTopics.get(id) === topic && count(due)))
      }
      if (!('completedLessons' in mastery) || !count(mastery.correct)) continue
      const ids = Array.isArray(mastery.completedLessons) ? mastery.completedLessons : []
      const valid = ids.filter(id => typeof id === 'string' && studyTopics.get(id) === topic)
      mastery.completedLessons = [...new Set(valid)].slice(0, mastery.correct)
    }
  }
  if (!validSave(save, name)) return null
  if (save.nameExchanges !== undefined) {
    const names = save.nameExchanges
    if (!record(names)) delete save.nameExchanges
    else save.nameExchanges = Object.fromEntries(Object.entries(names).filter(([id, status]) =>
      (status === 'known' || status === 'exchanged') && content.npcs.some(npc => npc.id === id)))
  }
  const opening = save.storyOpening
  if (opening !== undefined) {
    const { finished, objective } = progress(save)
    const id = objective?.lesson?.id
    if (finished || !id || opening?.lessonId !== id || !count(opening.next) || opening.next > (storyOpenings[id]?.length ?? 0)) {
      delete save.storyOpening
    }
  }
  return save
}

export function openProfile(name: string) {
  const key = prefix + name
  let raw: string | null
  try {
    raw = localStorage.getItem(key)
  } catch {
    // Do not replace a profile we could not read if storage later becomes writable.
    const error = 'Local saves are unavailable. This session is temporary.'
    return { save: fresh(name), saveError: error, recovered: false, persist: () => error }
  }
  const loaded = raw === null ? null : decode(raw, name)
  let damaged = loaded ? null : raw
  const save = loaded ?? fresh(name)
  function persist(next: Save) {
    try {
      if (damaged !== null) {
        localStorage.setItem(`creoland:recovery:${Date.now()}:${name}`, damaged)
        damaged = null
      }
      localStorage.setItem(key, JSON.stringify(next))
      return null
    } catch {
      return 'Could not save progress. Check your browser storage and free space.'
    }
  }
  const saveError = loaded ? null : persist(save)
  const recovered = !loaded && raw !== null && !saveError
  return { save, saveError, persist, recovered }
}
