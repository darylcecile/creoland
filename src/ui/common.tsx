import { useLayoutEffect, useRef, type ReactNode } from 'react'
import type { Action, GameState } from '../game/types'
import { content } from '../game'

export type Menu = 'Map' | 'Journal' | 'Bag' | 'Profiles'
export type GameProps = { state: GameState; dispatch(action: Action): void }
export const district = (id: string) => content.districts.find(place => place.id === id)!

export function Icon({ name, alt = '' }: { name: string; alt?: string }) {
  return <img className="sprite" src={`/hud/${name}.png`} alt={alt} draggable={false} />
}

function Portrait({ speaker }: { speaker: string }) {
  const npc = content.npcs.find(n => n.name === speaker)
  if (!npc) return <Icon name="talk" />
  // Row 0 is the player. NPC sprite indices are global.
  const row = 1 + npc.sprite
  return <span className="portrait" aria-hidden="true" style={{ backgroundPositionY: `${-48 * row}px` }} />
}

export function Panel({ title, icon, close, children, conversation = false }: {
  title: string; icon: string; close(): void; children: ReactNode; conversation?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    el.focus({ preventScroll: true })
    const view = window.visualViewport
    function fit() {
      if (!view) return
      el.style.setProperty('--visible', `${view.height}px`)
      el.style.setProperty('--offset', `${view.offsetTop}px`)
    }
    fit()
    view?.addEventListener('resize', fit)
    view?.addEventListener('scroll', fit)
    return () => {
      view?.removeEventListener('resize', fit)
      view?.removeEventListener('scroll', fit)
      el.close()
    }
  }, [])
  return <dialog ref={ref} className={conversation ? 'panel conversation' : 'panel'} aria-label={title}
    onCancel={e => { e.preventDefault(); close() }}
    onClick={e => { if (e.target === e.currentTarget && !conversation) close() }}>
    <section className="frame sheet">
      <header className="bar">{conversation ? <Portrait speaker={title} /> : <Icon name={icon} />}<h1>{title}</h1>
        <button className="exit" onClick={close} aria-label="Close" title="Close (Esc)">×</button>
      </header>
      {children}
    </section>
  </dialog>
}
