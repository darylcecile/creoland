import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { content, createGame, listProfiles } from './game'
import type { Target, World } from './game/types'
import { createWorld, isPlayTarget } from './world'
import { Bag, Profiles } from './ui/Bag'
import { Conversation } from './ui/Conversation'
import { Hud } from './ui/Hud'
import { Journal } from './ui/Journal'
import { IslandMap } from './ui/Map'
import { Panel, type Menu } from './ui/common'
import { useActivity } from './ui/activity'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource-variable/atkinson-hyperlegible-next'
import './ui/game.css'

function readSetting(key: string) {
  try { return localStorage.getItem(`creoland:${key}`) } catch { return null }
}

function saveSetting(key: string, value: string) {
  try { localStorage.setItem(`creoland:${key}`, value) } catch {
    // The store also checks storage and exposes the error in the HUD.
  }
}

function initialProfile() {
  const names = listProfiles()
  const last = readSetting('current')
  if (last && names.includes(last)) return last
  return names[0] ?? 'Player'
}

export default function App() {
  const [profile, choose] = useState(initialProfile)
  useEffect(() => saveSetting('current', profile), [profile])
  return <Island key={profile} profile={profile} choose={choose} />
}

const shortcuts: Record<string, Menu> = { m: 'Map', j: 'Journal', b: 'Bag' }

function Island({ profile, choose }: { profile: string; choose(name: string): void }) {
  const [store] = useState(() => createGame(profile))
  const { dispatch } = store
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const { dialogue, notice, saveError } = state
  const [menu, open] = useState<Menu | null>(null)
  const [nearby, setNearby] = useState<Target | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<World | null>(null)
  const activity = useActivity(store)
  const paused = !!menu || !!dialogue
  const [muted, mute] = useState(() => readSetting('muted') === 'true')
  const audio = useRef<AudioContext | null>(null)

  useLayoutEffect(() => {
    const instance = createWorld(canvas.current!, content, store.getSnapshot(), {
      onPosition: position => dispatch({ type: 'position', position }),
      onInteract: target => dispatch({ type: 'interact', target }),
      onActivity: () => activity.current(),
      onNearby: setNearby,
    })
    world.current = instance
    return () => { instance.destroy(); world.current = null }
  }, [activity, dispatch, store])
  useLayoutEffect(() => world.current?.update(state, paused), [state, paused])

  useEffect(() => {
    if (paused) return
    function key(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || event.isComposing) return
      if (event.defaultPrevented || !isPlayTarget(event.target, canvas.current)) return
      const name = shortcuts[event.key.toLowerCase()]
      if (name) open(name)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [paused])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => dispatch({ type: 'dismiss' }), 5000)
    return () => clearTimeout(timer)
  }, [notice, dispatch])

  useEffect(() => () => { void audio.current?.close(); audio.current = null }, [])
  function click(target: EventTarget) {
    if (muted || !window.AudioContext || !(target instanceof Element) || !target.closest('button')) return
    if (target.closest('.krl-key, .kreol-word, .isle-games, .study')) return
    const ctx = audio.current ??= new AudioContext()
    const tone = ctx.createOscillator()
    const volume = ctx.createGain()
    tone.type = 'square'
    tone.frequency.value = 660
    tone.frequency.setValueAtTime(880, ctx.currentTime + .035)
    volume.gain.value = .025
    volume.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .1)
    tone.connect(volume).connect(ctx.destination)
    tone.start()
    tone.stop(ctx.currentTime + .1)
  }

  const alerts = <>
    {saveError && <div className="save-error" role="alert">{saveError}</div>}
    {notice && <div role="status" className="message" onClick={() => dispatch({ type: 'dismiss' })}>{notice}</div>}
  </>
  return <main onClickCapture={e => click(e.target)}>
    <canvas className="world" ref={canvas} tabIndex={0} inputMode="none"
      aria-label="Creoland. Tap to walk, or move with WASD or the arrow keys. Press E to interact." />
    {!paused && <>
      <Hud state={state} dispatch={dispatch} open={open} nearby={nearby} world={world} />
      <div className="alerts">{alerts}</div>
    </>}
    {dialogue && <Panel title={dialogue.speaker} icon="talk" close={() => dispatch({ type: 'close' })} conversation>
      {alerts}
      <Conversation key={`${dialogue.speaker}:${dialogue.lesson?.id ?? dialogue.text}:${!!dialogue.askName}`}
        dialogue={dialogue} player={state.save.player} dispatch={dispatch} />
    </Panel>}
    {menu && <Panel key={menu} title={menu} icon={menu === 'Profiles' ? 'emblem' : menu.toLowerCase()} close={() => open(null)}>
      {alerts}
      {menu === 'Map' && <IslandMap state={state} />}
      {menu === 'Journal' && <Journal state={state} dispatch={dispatch} map={() => open('Map')} />}
      {menu === 'Bag' && <Bag state={state} dispatch={dispatch} profiles={() => open('Profiles')} />}
      {menu === 'Profiles' && <Profiles current={profile} displayName={state.save.player.displayName} dispatch={dispatch}
        choose={choose} muted={muted} error={saveError}
        toggle={() => { saveSetting('muted', String(!muted)); mute(!muted) }} />}
    </Panel>}
  </main>
}
