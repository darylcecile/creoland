import { useState, type ReactNode } from 'react'
import { Kreol } from '../pronunciation'
import { Sprite } from './art'
import { Phrase, random, shuffle, type Round } from './round'
import { kitchenPrompt, replies } from './speech'

const ingredients = {
  dizef: 'egg', diri: 'rice', karot: 'carrot', poul: 'chicken',
  pwason: 'fish', pomdamour: 'tomato',
}
type Layer = keyof typeof ingredients

function recipe(seed: number, level: number) {
  const draw = random(seed)
  const middle: Layer[] = [draw(2) ? 'poul' : 'pwason', draw(2) ? 'karot' : 'pomdamour']
  if (level >= 3) middle.push(middle.includes('karot') ? 'pomdamour' : 'karot')
  const target: Layer[] = ['dizef', ...shuffle(middle, draw), 'diri']
  const tray = shuffle(Object.keys(ingredients) as Layer[], draw)
  return { target, tray }
}

export function Kitchen({ seed, level, finish }: Round) {
  const [{ target, tray }] = useState(() => recipe(seed, level))
  const [layers, setLayers] = useState<Layer[]>([])
  const [flipped, setFlipped] = useState(false)
  const [hint, setHint] = useState<ReactNode>('Tap a picture to add a layer. The first goes on top when you flip it.')
  const full = layers.length === target.length
  const stack = flipped ? layers : layers.slice().reverse()
  const mismatch = layers.findIndex((layer, i) => layer !== target[i])

  function flip() {
    if (mismatch >= 0) {
      setFlipped(true)
      const layer = target[mismatch]
      setHint(<>Layer {mismatch + 1} from the top needs <Kreol text={layer} /> ({ingredients[layer]}). Tap a layer to remove it and return the rest to the bowl.</>)
      return
    }
    finish({ icon: 'diri', text: replies.kitchen, meaning: 'It’s good!',
      note: <>Your <Kreol text="bol renversé" /> has {ingredients[target[1]]} just under the fried egg. The rice you put in last forms the base on the plate.</> })
  }

  return <>
    <b><Kreol text="Bol renversé" /> · Plate order, top to bottom</b>
    <Phrase text={kitchenPrompt(target)} meaning={`Add ${target.map(layer => ingredients[layer]).join(' → ')}.`} />
    <div className="isle-grid">
      {tray.map(layer => <div key={layer} className="isle-item">
        <button aria-label={`Add ${layer}`} disabled={layers.includes(layer) || full} onClick={() => {
          setLayers([...layers, layer])
          setHint(<><Kreol text={layer} /> · {ingredients[layer]}. Tap a layer to remove it.</>)
        }}><Sprite name={layer} /></button>
        <Kreol text={layer} />
      </div>)}
    </div>
    <b>{flipped ? 'Plate' : 'Bowl'} · Top to bottom →</b>
    <div className="isle-stack">
      {stack.map((layer, i) => <button key={layer} data-lit={flipped && layer === target[i]}
        aria-label={`Remove ${layer}`} onClick={() => {
          setLayers(layers.filter(entry => entry !== layer))
          setFlipped(false)
          setHint('Back in the bowl. Remove any misplaced layers, then add the next layer on top.')
        }}><Sprite name={layer} size={24} />×</button>)}
      {Array.from({ length: target.length - layers.length }, (_, i) => <span key={i} />)}
    </div>
    <div role="status">{hint}</div>
    <div className="isle-actions">
      <button disabled={!layers.length} onClick={() => { setLayers([]); setFlipped(false); setHint('Start with the top of the finished dish.') }}>Empty bowl</button>
      <button className="isle-go" disabled={!full || flipped} onClick={flip}>Flip onto plate</button>
    </div>
  </>
}
