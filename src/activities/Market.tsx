import { useState, type ReactNode } from 'react'
import { Kreol } from '../pronunciation'
import { Sprite, type Icon } from './art'
import { Phrase, random, shuffle, type Round } from './round'
import { marketSegment, numbers, produce, replies } from './speech'

export function marketOrder(seed: number, level: number) {
  const draw = random(seed)
  const goods = shuffle(produce, draw).map(([name, label]) => {
    const icon: Icon = name === 'zanana' ? 'anana' : name
    return { name, label, icon, price: 4 + draw(14) }
  })
  const lines = goods.slice(0, 2 + Math.floor(level / 3)).map((item, i) => {
    const count = 1 + draw(2 + Math.floor(level / 2))
    const options = [item]
    if (level >= 2 && i === 0) options.push(goods[5])
    return { count, options }
  })
  const budget = lines.reduce((sum, line) => sum + line.count * Math.min(...line.options.map(item => item.price)), 0) + draw(4)
  const segments = lines.flatMap(({ count, options }, i) => {
    const prefix = i === 0 ? 'Donn mwa' : 'ek'
    const parts = [marketSegment(prefix, count, options[0].name)]
    if (options[1]) parts.push(marketSegment('ouswa', count, options[1].name))
    return parts
  })
  const meaning = lines.map(({ count, options }) => {
    const items = options.map(item => `${count} × ${item.label}`).join(' or ')
    return options.length > 1 ? `(${items})` : items
  })
  return {
    goods: shuffle(goods, draw), budget, lines,
    text: `${segments.join(' ')}, silvouple.`, segments: [...segments, 'silvouple.'],
    meaning: `Please give me ${meaning.join(' and ')}.`,
  }
}

export function Market({ seed, level, finish }: Round) {
  const [order] = useState(() => marketOrder(seed, level))
  const [basket, setBasket] = useState<number[]>([])
  const [hint, setHint] = useState<ReactNode>('Tap a picture to add one. Tap a word to listen.')
  const { goods, budget, lines } = order
  const left = budget - basket.reduce((sum, i) => sum + goods[i].price, 0)
  const quantity = (index: number) => basket.filter(i => i === index).length

  function buy(index: number) {
    if (left < goods[index].price) {
      setHint('Short on rupees. Undo the last item or clear the basket and try again.')
      return
    }
    setBasket([...basket, index])
    setHint(<><Kreol text={goods[index].name} /> · {goods[index].label} × {quantity(index) + 1}</>)
  }

  function check() {
    const extra = basket.find(i => !lines.some(line => line.options.includes(goods[i])))
    if (extra !== undefined) return setHint(<><Kreol text={goods[extra].name} /> is extra. Undo or clear the basket.</>)
    for (const { count, options } of lines) {
      const counts = options.map(item => quantity(goods.indexOf(item)))
      if (!counts.includes(count) || counts.reduce((a, b) => a + b) !== count) {
        const choices = options.map(item => item.label).join(' or ')
        setHint(<><Kreol text={numbers[count]} /> means {count}. Pick {count} of one kind: {choices}.</>)
        return
      }
    }
    finish({ icon: goods[basket[0]].icon, text: replies.market, meaning: 'Thank you very much!',
      note: <>The order cost Rs {budget - left}. Change: Rs {left}. Try saying the customer’s order aloud: <Kreol text={order.text} /></> })
  }

  return <>
    <Phrase text={order.text} segments={order.segments} meaning={order.meaning} />
    <b>Customer’s budget: Rs {left} left of {budget} · Basket × {basket.length}</b>
    <div className="isle-grid">
      {goods.map((item, i) => <div key={item.name} className="isle-item">
        <button data-lit={quantity(i) > 0} onClick={() => buy(i)}
          aria-label={`Add ${item.name}, Rs ${item.price}, ${quantity(i)} in basket`}>
          <Sprite name={item.icon} /><small>Rs {item.price} · ×{quantity(i)}</small>
        </button>
        <Kreol text={item.name} />
      </div>)}
    </div>
    <div role="status">{hint}</div>
    <div className="isle-actions">
      <button disabled={!basket.length} onClick={() => { setBasket(basket.slice(0, -1)); setHint('One item returned.') }}>Undo</button>
      <button disabled={!basket.length} onClick={() => { setBasket([]); setHint('Basket cleared. All rupees returned.') }}>Clear</button>
      <button className="isle-go" onClick={check}>Check basket</button>
    </div>
  </>
}
