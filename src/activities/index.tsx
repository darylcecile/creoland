import { useRef, useState } from 'react'
import { Sprite } from './art'
import { Festival } from './Festival'
import { Kitchen } from './Kitchen'
import { Market } from './Market'
import { Phrase, type Result } from './round'
import { Sega } from './Sega'
import './activities.css'

const games = [
  { title: 'Market run', icon: 'anana', detail: 'Fill an order with limited rupees.', Game: Market },
  { title: 'Island kitchen', icon: 'diri', detail: 'Layer and flip a bol renversé.', Game: Kitchen },
  { title: 'Séga practice', icon: 'ravann', detail: 'Echo a percussion pattern.', Game: Sega },
  { title: 'Festival days', icon: 'lamp', detail: 'Decorate with directions in Creole.', Game: Festival },
] as const

type Props = { seed: number; level: number; completed: number; onComplete: () => void }
type Session = { game: typeof games[number]; seed: number; level: number }

export function Activities({ seed, level, completed, onComplete }: Props) {
  const [session, setSession] = useState<Session | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const awarded = useRef(false)

  function start(game: Session['game']) {
    awarded.current = false
    setResult(null)
    setSession({ game, seed: seed ^ Math.imul(completed + 1, 0x9e3779b1) ^ (level << 16), level })
  }

  function finish(reward: Result) {
    if (awarded.current) return
    awarded.current = true
    setResult(reward)
    onComplete()
  }

  if (!session) return <div className="isle-games">
    {games.map(game => <button key={game.title} className="isle-choice" onClick={() => start(game)}>
      <Sprite name={game.icon} size={48} />
      <span><strong>{game.title}</strong><small>{game.detail}</small></span>
      <span aria-hidden="true">›</span>
    </button>)}
  </div>

  const { game: { Game, title } } = session
  return <div className="isle-games">
    <div className="isle-heading">
      <button onClick={() => { setSession(null); setResult(null) }}>‹ Games</button>
      <strong>{title}</strong>
    </div>
    {result ? <>
      <div className="isle-win" role="status"><Sprite name={result.icon} size={60} />Round complete!</div>
      <Phrase text={result.text} meaning={result.meaning} open />
      <div>{result.note}</div>
      <button className="isle-go" onClick={() => start(session.game)}>Play again</button>
    </> : <Game seed={session.seed} level={session.level} finish={finish} />}
  </div>
}
