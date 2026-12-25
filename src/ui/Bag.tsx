import { useEffect, useState } from 'react'
import { content, listProfiles } from '../game'
import { Kreol, MixedText } from '../pronunciation'
import { district, Icon, type GameProps } from './common'
import { DisplayName } from './Conversation'
import { ItemIcon } from './ItemIcon'
import { textAction } from './textAction'

function Boost({ until }: { until: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (until <= now) return
    const timer = setTimeout(() => setNow(Date.now()), 1000)
    return () => clearTimeout(timer)
  }, [until, now])
  return until > now && <p>Speed boost · {Math.ceil((until - now) / 1000)}s</p>
}

export function Bag({ state, dispatch, profiles }: GameProps & { profiles(): void }) {
  const { player } = state.save
  const items = content.items.filter(item => player.inventory[item.id])
  const shop = content.npcs.find(n => n.role === 'merchant' && n.districtId === player.districtId)
  const mechanic = content.npcs.find(n => n.role === 'bike')
  return <div className="scroll stack">
    <div className="inline balance"><Icon name="coin" />Rs {player.coins}
      <button className="key" onClick={profiles}>Profiles</button></div>
    <Boost key={player.boostUntil} until={player.boostUntil} />
    {!items.length && <p>Your bag is empty. Explore landmarks or buy food from {shop?.name ?? 'a merchant'}.</p>}
    {items.map(item => <div key={item.id} className="entry inline">
      <ItemIcon itemId={item.id} />
      <div style={{ minWidth: 0 }}>
        <strong>{item.kind === 'food' ? <Kreol text={item.name} /> : <MixedText text={item.name} />} ×&nbsp;{player.inventory[item.id]}</strong>
        <p>{item.description}</p>
        {item.kind === 'food' && <p>Use: +60s speed boost</p>}
      </div>
      {item.kind === 'food' && <button className="key primary" style={{ flex: 'none' }}
        aria-label={`Use ${item.name} for a 60-second speed boost`}
        onClick={() => dispatch({ type: 'use', itemId: item.id })}>Use</button>}
    </div>)}
    <div className="inline"><Icon name="bike" /><h2>Bicycle</h2></div>
    {player.bicycle === 'none' ? mechanic && <p>Borrow or buy a bicycle from {mechanic.name} in {district(mechanic.districtId).name}.</p>
      : <div className="inline">{player.bicycle === 'owned' ? 'Owned' : 'Borrowed'}
        <button className="key" onClick={() => dispatch({ type: 'bike', mode: 'toggle' })}>{player.riding ? 'Dismount' : 'Ride bicycle'}</button></div>}
  </div>
}

export function Profiles({ current, choose, muted, toggle, error, displayName, dispatch }: {
  displayName?: string; dispatch: GameProps['dispatch']
  current: string; choose(name: string): void; muted: boolean; toggle(): void; error: string | null
}) {
  const [name, setName] = useState('')
  const profiles = listProfiles()
  const exists = profiles.includes(name.trim())
  const create = textAction(name, () => choose(name.trim()), exists)
  return <div className="scroll stack">
    <h2>{current === 'Player' ? 'Default island' : `Profile · ${current}`}</h2>
    <DisplayName key={displayName} displayName={displayName} dispatch={dispatch} />
    {!error && <p>Progress saves automatically in this browser. Return here to switch islands.</p>}
    {profiles.filter(p => p !== current).map(p => <button key={p} className="key" onClick={() => choose(p)}>Resume · {p === 'Player' ? 'Default island' : p}</button>)}
    <div className="stack" role="group" aria-labelledby="new-profile-label">
      <label id="new-profile-label" htmlFor="new-name">New profile</label>
      <div className="inline">
        <input id="new-name" className="field" placeholder="Profile name" value={name} maxLength={20}
          onChange={e => setName(e.target.value)} enterKeyHint="done" onKeyDown={create.onKeyDown} />
        <button type="button" className="key primary" disabled={create.disabled} onClick={create.run}>Create</button>
      </div>
      {exists && <p>This name already has an island.</p>}
    </div>
    <h2>Controls</h2>
    <p>Move with the pad, arrow keys or WASD. Approach someone and tap the speech bubble or press E.</p>
    <p>M: Map · J: Journal · B: Bag · Esc: Close</p>
    <button className="key" aria-pressed={!muted} onClick={toggle}><Icon name="sound" />Sound effects: {muted ? 'Off' : 'On'}</button>
  </div>
}
