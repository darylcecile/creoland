import { answer, chooseAdventure, chooseSide, continueDialogue, interact, introduce } from './dialogue'
import { openProfile, validPosition } from './profiles'
import { advanceCampaign, grant, progress, study, updateIsland } from './progress'
import { bicycle, buy, travel, use } from './services'
import type { Action, CreateGame, GameState } from './types'

export { content } from './content'
export { listProfiles } from './profiles'

function apply(state: GameState, action: Action) {
  const { save } = state
  switch (action.type) {
    case 'interact': return interact(state, action.target)
    case 'introduce': return introduce(state, action.name)
    case 'side': return chooseSide(state, action.id)
    case 'campaign': return chooseAdventure(state)
    case 'answer': return answer(state, action.answer)
    case 'bike': return bicycle(state, action.mode)
    case 'travel': return travel(state, action)
    case 'buy': return buy(state, action.itemId)
    case 'use': return use(state, action.itemId)
    case 'position':
      if (validPosition(action.position)) save.player.position = { ...action.position }
      return
    case 'activity':
      if (Number.isFinite(action.ms) && action.ms >= 1) {
        const message = advanceCampaign(save, { type: 'activity', ms: Math.floor(action.ms) })
        if (message) state.notice = message
      }
      return
    case 'miniGame':
      save.activities++
      state.notice = grant(save, { xp: 10, coins: 3 })
      return
    case 'spoken':
      save.spoken++
      return
    case 'study': {
      const reward = study(save, action.lessonId, action.correct, state.dialogue)
      if (reward) state.notice = reward
      return
    }
    case 'continue': return continueDialogue(state)
    case 'close': state.dialogue = null; return
    case 'dismiss': state.notice = null; return
  }
}

export const createGame: CreateGame = profile => {
  const { save, saveError, persist, recovered } = openProfile(profile)
  const listeners = new Set<() => void>()
  let state: GameState = {
    save, saveError, ...progress(save), dialogue: null,
    notice: recovered ? 'The previous save was unreadable. A backup was kept and a new game started.' : null,
  }
  if (state.finished && !save.campaign.adventure) {
    advanceCampaign(save, { type: 'start' })
    Object.assign(state, progress(save))
    state.saveError = persist(save)
  }
  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispatch(action) {
      const next = { ...state, save: { ...state.save, player: { ...state.save.player } } }
      apply(next, action)
      if (action.type === 'close' || action.type === 'dismiss') {
        next.save = state.save
      } else {
        updateIsland(next)
        next.saveError = persist(next.save)
      }
      state = next
      listeners.forEach(listener => listener())
    },
  }
}
