import { content } from './content'
import { grant } from './progress'
import type { Action, Dialogue, GameState, NPC, Player, Target } from './types'

const bicyclePrice = 120
const fare = 3

export function services(role: NPC['role'], player: Player) {
  const options: Dialogue['options'] = []
  if (role === 'merchant') {
    for (const item of content.items) {
      if (item.price === undefined) continue
      options.push({ label: `${item.name} · Rs ${item.price}`, action: { type: 'buy', itemId: item.id } })
    }
  }
  if (role !== 'bike') return options
  if (player.bicycle === 'none') {
    options.push({ label: 'Borrow a bicycle · Free', action: { type: 'bike', mode: 'borrow' } })
  } else {
    const label = player.riding ? 'Get off the bicycle' : 'Ride the bicycle'
    options.push({ label, action: { type: 'bike', mode: 'toggle' } })
  }
  if (player.bicycle === 'borrowed') {
    options.push({ label: 'Return the bicycle', action: { type: 'bike', mode: 'return' } })
  }
  if (player.bicycle !== 'owned') {
    options.push({ label: `Buy a bicycle · Rs ${bicyclePrice}`, action: { type: 'bike', mode: 'buy' } })
  }
  return options
}

function spend(player: Player, price: number) {
  if (player.coins < price) return `You need Rs ${price - player.coins} more.`
  player.coins -= price
  return null
}

export function bicycle(state: GameState, mode: Extract<Action, { type: 'bike' }>['mode']) {
  const { player } = state.save
  const offered = state.dialogue?.options.some(({ action }) => action.type === 'bike' && action.mode === mode)
  const ridingControl = mode === 'toggle' && player.bicycle !== 'none' && !state.dialogue
  if (!offered && !ridingControl) return
  state.dialogue = null
  if (mode === 'buy') {
    state.notice = spend(player, bicyclePrice)
    if (state.notice) return
    player.bicycle = 'owned'
    player.riding = true
    state.notice = 'The bicycle is yours!'
  } else if (mode === 'borrow') {
    player.bicycle = 'borrowed'
    player.riding = true
    state.notice = 'Bicycle borrowed. Bring it back when you’re done.'
  } else if (mode === 'return') {
    player.bicycle = 'none'
    player.riding = false
    state.notice = 'Bicycle returned.'
  } else {
    player.riding = !player.riding
    state.notice = player.riding ? 'Riding the bicycle.' : 'Walking again.'
  }
}

export function buy(state: GameState, itemId: string) {
  const item = content.items.find(entry => entry.id === itemId)
  if (item?.price === undefined || !state.dialogue?.options.some(({ action }) => action.type === 'buy' && action.itemId === itemId)) return
  state.dialogue = null
  state.notice = spend(state.save.player, item.price)
  if (state.notice) return
  grant(state.save, { xp: 0, coins: 0, itemId })
  state.notice = `${item.name} added to your bag.`
}

export function use(state: GameState, id: string) {
  const { player } = state.save
  const item = content.items.find(entry => entry.id === id)
  if (!item || !player.inventory[id]) return
  if (item.kind !== 'food') {
    state.notice = item.description
    return
  }
  const inventory = { ...player.inventory }
  if (--inventory[id] === 0) delete inventory[id]
  player.inventory = inventory
  player.boostUntil = Math.max(Date.now(), player.boostUntil) + 60_000
  state.notice = `${item.name} · Move faster for one extra minute.`
}

function neighbours(player: Player) {
  return content.districts.find(district => district.id === player.districtId)!.neighbours
}

export function directions(state: GameState, target: Extract<Target, { kind: 'bus' | 'exit' }>): Dialogue | null {
  const { player } = state.save
  const options: Dialogue['options'] = []
  if (target.kind === 'bus') {
    for (const district of content.districts) {
      if (district.id === player.districtId || !state.unlocked.includes(district.id)) continue
      options.push({ label: district.name, action: { type: 'travel', mode: 'bus', districtId: district.id } })
    }
    const text = options.length ? `Each ride costs Rs ${fare}. Where to?` : 'Earn XP to open the next stop.'
    return { speaker: 'Island bus', text, options }
  }
  const district = content.districts.find(d => d.id === target.id)
  if (!district || !neighbours(player).includes(target.id)) return null
  let text = `This road opens at ${district.minXp} XP. You have ${player.xp} XP.`
  if (state.unlocked.includes(target.id)) {
    text = district.description
    const label = player.riding ? 'Cycle there' : 'Walk there'
    options.push({ label, action: { type: 'travel', mode: 'road', districtId: district.id } })
  }
  return { speaker: district.name, text, options }
}

export function travel(state: GameState, { districtId, mode }: Extract<Action, { type: 'travel' }>) {
  const { save, unlocked } = state
  const { player } = save
  const destination = content.districts.find(d => d.id === districtId)
  if (!destination || player.districtId === districtId) return
  state.dialogue = null
  if (!unlocked.includes(districtId)) {
    state.notice = `${destination.name} opens at ${destination.minXp} XP.`
    return
  }
  if (mode === 'road' && !neighbours(player).includes(districtId)) {
    state.notice = 'There is no direct road. Try the bus.'
    return
  }
  if (mode === 'bus') {
    const error = spend(player, fare)
    if (error) {
      state.notice = `${error} The roads are free.`
      return
    }
  }
  player.districtId = districtId
  player.position = null
  if (!save.visited.includes(districtId)) save.visited = [...save.visited, districtId]
  state.notice = `Welcome to ${destination.name}!`
}
