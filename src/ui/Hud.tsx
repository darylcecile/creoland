import { useRef, useState, type PointerEvent, type RefObject } from 'react'
import { content } from '../game'
import type { Point, Target, World } from '../game/types'
import { district, Icon, type GameProps, type Menu } from './common'

const directions = [
  ['up', 'W', 0, -1], ['left', 'A', -1, 0], ['down', 'S', 0, 1], ['right', 'D', 1, 0],
] as const

function Pad({ move }: { move(vector: Point): void }) {
  const [pressed, press] = useState('')
  const pointer = useRef<number | null>(null)
  function steer(event: PointerEvent) {
    if (pointer.current !== event.pointerId) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left - rect.width / 2
    const y = event.clientY - rect.top - rect.height / 2
    const distance = Math.hypot(x, y)
    if (distance < rect.width / 10) {
      press('')
      move({ x: 0, y: 0 })
      return
    }
    const horizontal = Math.abs(x) > Math.abs(y)
    const dir = horizontal ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up')
    press(dir)
    move({ x: Math.round(x / distance), y: Math.round(y / distance) })
  }
  function stop(event: PointerEvent) {
    if (pointer.current !== event.pointerId) return
    pointer.current = null
    press('')
    move({ x: 0, y: 0 })
  }
  return <div className="pad" onPointerDown={event => {
    if (pointer.current !== null || event.button !== 0) return
    pointer.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    steer(event)
  }} onPointerMove={steer} onLostPointerCapture={stop} onPointerCancel={stop} onPointerUp={stop}
    onContextMenu={event => event.preventDefault()}>
    {directions.map(([dir, key, x, y]) => <button key={dir} className={`pad-key ${dir}`} aria-label={`Move ${dir}`}
      data-pressed={pressed === dir} onKeyDown={e => {
        if (e.key === ' ' || e.key === 'Enter') move({ x, y })
      }} onKeyUp={() => move({ x: 0, y: 0 })} onBlur={() => move({ x: 0, y: 0 })}>
      <span>{key}</span><i />
    </button>)}
  </div>
}

function actionLabel(target: Target | null) {
  switch (target?.kind) {
    case 'bus': return 'Bus'
    case 'discovery': return 'Look'
    case 'exit': return 'Travel'
    case 'npc': return content.npcs.find(n => n.id === target.id)?.name ?? 'Talk'
    default: return 'Talk'
  }
}

export function Hud({ state, dispatch, open, world, nearby }: GameProps & {
  open(menu: Menu): void; world: RefObject<World | null>; nearby: Target | null
}) {
  const { player, season } = state.save
  const here = district(player.districtId)
  const next = content.districts.find(d => !state.unlocked.includes(d.id))
  const progress = next ? player.xp / next.minXp : 1
  return <div className="hud">
    <div className="topline">
      <button className="frame location" onClick={() => open('Profiles')} aria-label={player.displayName ? `Profiles · ${player.displayName}` : 'Profiles'} title="Profiles & settings">
        <Icon name={season === 'wet' ? 'rain' : 'sun'} alt={`${season} season`} />
        <span className="locality"><strong>{here.name}</strong>
          <span className="xp"><i><b style={{ width: `${100 * progress}%` }} /></i>{player.xp} XP</span>
        </span>
      </button>
      <nav aria-label="Game menu">{(['Map', 'Journal', 'Bag'] as const).map(menu =>
        <button key={menu} className="frame tile" onClick={() => open(menu)} title={`${menu} (${menu[0]})`} aria-label={menu}>
          <Icon name={menu.toLowerCase()} /><kbd>{menu[0]}</kbd>
        </button>)}
      </nav>
    </div>
    {state.objective && <button className="frame objective" onClick={() => open('Journal')}>
      <Icon name="pin" /><span>{state.objective.districtId !== player.districtId && `${district(state.objective.districtId).name} · `}{state.objective.objective}</span>
    </button>}
    <Pad move={vector => world.current?.move(vector)} />
    <div className="actions">
      {player.bicycle !== 'none' && <button className="frame tile" aria-label={player.riding ? 'Dismount' : 'Ride bicycle'}
        aria-pressed={player.riding} onClick={() => dispatch({ type: 'bike', mode: 'toggle' })}><Icon name="bike" /></button>}
      {nearby && <button className="frame interact" aria-label={actionLabel(nearby)} data-ready="true" title="Interact (E)"
        onClick={() => world.current?.interact()}><Icon name="talk" /><span>{actionLabel(nearby)}</span><kbd>E</kbd></button>}
    </div>
  </div>
}
