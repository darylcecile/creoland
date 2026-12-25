import { useState, type ReactNode } from 'react'
import { Kreol } from '../pronunciation'
import { Sprite } from './art'
import { Phrase, random, shuffle, type Round } from './round'
import { columns, festivalPrompt, position, replies, rows } from './speech'

const events = [
  { title: 'Divali', icon: 'lamp', noun: 'lamp',
    note: 'Families light up their homes, make sweets and draw colourful rangoli for the festival of lights.' },
  { title: 'Chinese New Year', icon: 'lanvlop', noun: 'red envelope',
    note: 'Red envelopes carry wishes for good fortune. Look out for lion dances in Chinatown in Port Louis.' },
  { title: 'Independence & Republic Day', icon: 'drapo', noun: 'flag',
    note: 'The four stripes of the Mauritian flag appear across the island for the national holiday on 12 March.' },
  { title: 'Christmas', icon: 'kado', noun: 'gift',
    note: 'As families exchange gifts in December, flamboyant trees bloom bright red in the Mauritian summer.' },
] as const

export function Festival({ seed, level, finish }: Round) {
  const draw = random(seed)
  const event = events[draw(events.length)]
  const targets = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], draw).slice(0, 3 + Math.floor(level / 2))
  const [step, setStep] = useState(0)
  const [hint, setHint] = useState<ReactNode>('Follow the directions to decorate the display.')
  const target = targets[step]

  function place(i: number) {
    if (i !== target) {
      const rightRow = Math.floor(i / 3) === Math.floor(target / 3)
      const clue = rightRow ? columns[target % 3] : rows[Math.floor(target / 3)]
      setHint(<>{rightRow ? 'Right row! Check the column.' : 'Check the row.'} <Kreol text={clue[0]} /> means {clue[1]}.</>)
    } else if (step + 1 === targets.length) {
      finish({ icon: event.icon, text: replies.festival, meaning: 'Let’s go!', note: `The display is ready. Invite a friend to join the celebrations. ${event.note}` })
    } else {
      setStep(step + 1)
      setHint(<><Kreol text={position(i, 0)} /> · {position(i, 1)}. Now place the next {event.noun}.</>)
    }
  }

  return <>
    <b>{event.title} · {step + 1}/{targets.length}</b>
    <Phrase text={festivalPrompt(event.icon, target)} meaning={`Put a ${event.noun} at the ${position(target, 1)}.`} />
    <div className="isle-grid isle-display">
      {Array.from({ length: 9 }, (_, i) => {
        const placed = targets.slice(0, step).includes(i)
        return <button key={i} disabled={placed} data-lit={placed} aria-label={position(i, 1)} onClick={() => place(i)}>
          {placed ? <Sprite name={event.icon} /> : <span aria-hidden="true">+</span>}
        </button>
      })}
    </div>
    <div role="status">{hint}</div>
    <small>{event.note}</small>
  </>
}
