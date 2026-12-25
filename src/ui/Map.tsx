import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { content } from '../game'
import type { GameState, Point } from '../game/types'
import { buildLayout, joFollows, pathDistance, type Layout, type Site } from '../world/layout'
import { district, Icon } from './common'

function paint(chart: HTMLCanvasElement, layout: Layout) {
  const ctx = chart.getContext('2d')!
  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.width; x++) {
      const shore = layout.bank(x, y)
      let color = shore < -1 ? '#41bfc9' : '#88e5d9'
      if (shore > 0) color = shore < 1.4 ? '#f7db90' : '#a3da70'
      if (layout.deck(x, y)) color = '#bd8356'
      else if (shore > 0 && layout.roads.some(r => pathDistance({ x, y }, r) < r.radius)) color = '#fff1bd'
      ctx.fillStyle = color
      ctx.fillRect(x * 2, y * 2, 2, 2)
    }
  }
  for (const p of layout.props) {
    const building = p.art === 'house' || p.art === 'stall'
    if (!building && p.art !== 'tree' && p.art !== 'palm') continue
    const size = building ? 8 : 3
    ctx.fillStyle = building ? '#b64d39' : '#379763'
    ctx.fillRect(p.x * 2 - size / 2, p.y * 2 - size, size, size)
    ctx.fillStyle = building ? '#ff9451' : '#63bd58'
    ctx.fillRect(p.x * 2 - size / 2, p.y * 2 - size, size, size - 1)
  }
}

function directions(player: Point, site: Site) {
  const x = Math.round(site.x - player.x), y = Math.round(site.y - player.y)
  const steps = []
  if (x) steps.push(`${Math.abs(x)} ${x > 0 ? 'right' : 'left'}`)
  if (y) steps.push(`${Math.abs(y)} ${y > 0 ? 'down' : 'up'}`)
  return steps.join(', ') || 'Here'
}

function label(site: Site) {
  const t = site.target
  if (t.kind === 'exit') return `Road to ${site.name}`
  if (t.kind === 'bus') return 'Bus stop'
  if (t.kind === 'npc') {
    const npc = content.npcs.find(n => n.id === t.id)
    if (npc?.role === 'merchant') return `${site.name} · Food`
    if (npc?.role === 'bike') return `${site.name} · Bikes`
  }
  return site.name
}

function LocalMap({ state }: { state: GameState }) {
  const { objective, save: { player, seed } } = state
  const following = joFollows(state.save)
  const layout = useMemo(() => buildLayout(content, player.districtId, seed, following), [player.districtId, seed, following])
  const chart = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => paint(chart.current!, layout), [layout])
  const [selected, select] = useState<Site>()
  const goal = objective?.target
  const local = objective?.districtId === player.districtId
  const target = layout.targets.find(({ target: t }) => {
    if (!local) return t.kind === 'bus'
    return goal && t.kind === goal.kind && (t.kind === 'bus' || goal.kind !== 'bus' && t.id === goal.id)
  })
  const site = selected ?? target ?? layout.targets[0]
  const here = player.position ?? layout.spawn
  const offset = (p: Point) => ({ left: `${100 * (p.x + .5) / layout.width}%`, top: `${100 * (p.y + .5) / layout.height}%` })
  return <div className="scroll stack">
    <h2>{layout.district.name} · {layout.district.kind}</h2>
    <div className="chart">
      <canvas ref={chart} width={layout.width * 2} height={layout.height * 2} aria-label="Local roads and landmarks" />
      {layout.targets.map(s => <i key={s.name} style={offset(s)} />)}
      <b style={offset(here)} /><span style={offset(site)}><Icon name="pin" /></span>
    </div>
    <div aria-live="polite"><strong>{label(site)}</strong> · {directions(here, site)} from the blue dot</div>
    {!local && objective && <p>Take the bus to {district(objective.districtId).name} for your next objective.</p>}
    <div className="sites">{layout.targets.map(s => <button key={s.name} className="key" aria-pressed={site === s}
      onClick={() => select(s)}>{label(s)}</button>)}</div>
  </div>
}

const centres = [[24,73], [39,79], [60,75], [67,55], [52,39], [38,47], [29,30]]

export function IslandMap({ state }: { state: GameState }) {
  const { objective, save: { player, visited } } = state
  const [local, setLocal] = useState(false)
  const [selected, select] = useState(player.districtId)
  const place = district(selected)
  function status(id: string) {
    if (id === player.districtId) return 'You are here'
    if (!state.unlocked.includes(id)) return `Locked · ${district(id).minXp} XP`
    return visited.includes(id) ? 'Visited' : 'Open'
  }
  return <>
    <div className="tabs"><button aria-pressed={!local} onClick={() => setLocal(false)}>Island</button>
      <button aria-pressed={local} onClick={() => setLocal(true)}>Local map</button></div>
    {local ? <LocalMap state={state} /> : <div className="scroll stack">
      <div className="island">
        <img src="/hud/island.png" alt="" />
        {content.districts.map((d, i) => <button key={d.id} className="marker" aria-label={d.name}
          style={{ left: `${centres[i][0]}%`, top: `${centres[i][1]}%` }} onClick={() => select(d.id)}
          aria-current={d.id === player.districtId ? 'location' : undefined} aria-pressed={d.id === selected}>
          {(d.id === player.districtId || d.id === selected) && <Icon name="pin" />}
          <span>{i + 1}</span></button>)}
      </div>
      <div aria-live="polite"><h2>{place.name} · {place.kind}</h2>{status(place.id)}
        <p>{place.description}</p></div>
      <h2>Island route · {player.xp} XP</h2>
      <p>Walk or cycle between stops. Find the bus and road signs on the local map.</p>
      <div className="route">{content.districts.map((d,i) => <button className="key" key={d.id} aria-pressed={selected === d.id}
        onClick={e => { select(d.id); e.currentTarget.closest('.scroll')?.scrollTo(0,0) }}>
        <span>{i + 1}. {d.name}{d.id === objective?.districtId && ' ★'}</span><span>{status(d.id)}</span>
      </button>)}</div>
      {objective && <p>★ Objective: {objective.objective}</p>}
    </div>}
  </>
}
