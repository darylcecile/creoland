export type DistrictId = string
export type Season = 'wet' | 'dry'
export type Direction = 'up' | 'down' | 'left' | 'right'
export interface Point { x: number; y: number }
export interface Position extends Point { facing: Direction }

export interface District {
  id: DistrictId
  name: string
  kind: 'village' | 'town' | 'city'
  biome: 'coast' | 'forest' | 'farm' | 'hills' | 'river' | 'market' | 'harbour'
  description: string
  minXp: number
  neighbours: DistrictId[]
}
export interface NPC {
  id: string
  name: string
  districtId: DistrictId
  sprite: number
  role: 'resident' | 'bike' | 'merchant'
  greeting: string
}
export interface Discovery { id: string; districtId: DistrictId; name: string; description: string; reward: Reward }
export interface Item { id: string; name: string; description: string; kind: 'food' | 'tool' | 'keepsake'; price?: number }
export interface Reward { xp: number; coins: number; itemId?: string }
export type Target =
  | { kind: 'npc' | 'discovery'; id: string }
  | { kind: 'exit'; id: DistrictId }
  | { kind: 'bus' }
export interface Lesson {
  id: string
  speechText?: string
  mode?: 'choice' | 'type' | 'listen' | 'speak'
  prompt: string
  hint: string
  answers: readonly string[]
  choices?: readonly string[]
  explanation: string
}
export interface StoryTurn { text: string; lesson: Lesson }
export interface QuestStep {
  districtId: DistrictId
  target: Target
  objective: string
  dialogue: string
  lesson?: Lesson
}
export interface Quest {
  id: string
  title: string
  kind: 'main' | 'side'
  requires: string[]
  steps: QuestStep[]
  reward: Reward
}
export interface Content { districts: District[]; npcs: NPC[]; discoveries: Discovery[]; items: Item[]; quests: Quest[] }

export interface Practice extends Lesson {
  topic: string
  skill: string
  level: 1 | 2 | 3 | 4 | 5
  context: string
}
export interface Mastery {
  correct: number
  attempts: number
  streak: number
  dueTurn: number
  completedLessons?: string[]
  reviewTurns?: Record<string, number>
}
export interface Adventure { id: string; title: string; steps: QuestStep[]; reward: Reward }
export interface CampaignState {
  activeMs: number
  completed: number
  turn: number
  mastery: Record<string, Mastery>
  milestones: string[]
  adventure: Adventure | null
  step: number
  recent: string[]
}
export interface CampaignContext { seed: number; content: Content; unlocked: DistrictId[]; districtId: DistrictId }
export type CampaignEvent =
  | { type: 'start' }
  | { type: 'activity'; ms: number }
  | { type: 'interact'; target: Target }
  | { type: 'answer'; lessonId: string; correct: boolean }
export interface CampaignAPI {
  initial(): CampaignState
  valid(value: unknown): value is CampaignState
  advance(state: CampaignState, event: CampaignEvent, context: CampaignContext): {
    state: CampaignState; reward?: Reward; message?: string
  }
}

export interface Player {
  name: string
  displayName?: string
  xp: number
  coins: number
  districtId: DistrictId
  position: Position | null
  inventory: Record<string, number>
  bicycle: 'none' | 'borrowed' | 'owned'
  riding: boolean
  boostUntil: number
}
export interface Save {
  version: 1
  seed: number
  player: Player
  season: Season
  visited: DistrictId[]
  discovered: string[]
  questSteps: Record<string, number>
  storyOpening?: { lessonId: string; next: number }
  nameExchanges?: Record<string, 'known' | 'exchanged'>
  canonicalRadioGreeting?: boolean
  completed: string[]
  campaign: CampaignState
  activities: number
  spoken: number
  practice: Record<string, Mastery>
}
export interface Dialogue {
  speaker: string
  text: string
  askName?: boolean
  storyTurn?: boolean
  target?: Extract<Target, { kind: 'npc' | 'discovery' }>
  branch?: { kind: 'quest' | 'campaign'; id: string }
  lesson?: Lesson
  feedback?: { correct: boolean; text: string; reply?: string }
  completion?: string
  options: { label: string; action: Action }[]
}
export interface GameState {
  save: Save
  unlocked: DistrictId[]
  objective: QuestStep | null
  dialogue: Dialogue | null
  notice: string | null
  saveError: string | null
  finished: boolean
}
export type Action =
  | { type: 'miniGame' }
  | { type: 'spoken' }
  | { type: 'study'; lessonId: string; correct: boolean }
  | { type: 'position'; position: Position }
  | { type: 'interact'; target: Target }
  | { type: 'introduce'; name: string }
  | { type: 'side'; id: string }
  | { type: 'answer'; answer: string }
  | { type: 'travel'; districtId: DistrictId; mode: 'road' | 'bus' }
  | { type: 'bike'; mode: 'borrow' | 'buy' | 'return' | 'toggle' }
  | { type: 'use' | 'buy'; itemId: string }
  | { type: 'activity'; ms: number }
  | { type: 'continue' | 'close' | 'dismiss' | 'campaign' }
export interface GameStore {
  getSnapshot(): GameState
  subscribe(listener: () => void): () => void
  dispatch(action: Action): void
}
export type CreateGame = (profile: string) => GameStore
export interface WorldCallbacks {
  onPosition(position: Position): void
  onNearby(target: Target | null): void
  onInteract(target: Target): void
  onActivity(): void
}
export interface World {
  update(state: GameState, paused: boolean): void
  move(vector: Point): void
  interact(): void
  destroy(): void
}
export type CreateWorld = (canvas: HTMLCanvasElement, content: Content, state: GameState, callbacks: WorldCallbacks) => World
