import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import meanings from '../language/meanings.json'

const dictionary = new Map(Object.entries<string>(meanings))
const possessives = new Map([['mo', 'my'], ['to', 'your'], ['ou', 'your']])
const nouns = new Set(['ser', 'frer', 'mama', 'papa', 'granmer', 'fami', 'linvitasion', 'nom', 'lakaz', 'tablo'])

export function meaningFor(word: string, next?: string, previous?: string) {
  const key = word.normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}'-]+/gu, ' ').trim()
  const following = next?.toLowerCase() ?? ''
  const preceding = previous?.toLowerCase() ?? ''
  if (key === 'penn') return preceding === 'finn' ? 'painted' : 'paint'
  if (key === 'tablo' && (possessives.has(preceding) || preceding === 'zoli')) return 'painting'
  if (nouns.has(following) && possessives.has(key)) return possessives.get(key)
  if (key === 'dir' && ['mwa', 'li', 'nou'].includes(following)) return 'tell'
  if (key === 'vin' && following === 'minit') return 'twenty'
  return dictionary.get(key)
}

type Props = { anchor: HTMLButtonElement; meaning: string; dismiss: (value: null) => void }

export function WordMeaning({ anchor, meaning, dismiss }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const host = anchor.closest('dialog') ?? document.body
  useLayoutEffect(() => {
    const tip = ref.current!
    const { width, height } = tip.getBoundingClientRect()
    const word = anchor.getBoundingClientRect()
    const bounds = (anchor.closest('.scroll') ?? host).getBoundingClientRect()
    const viewport = window.visualViewport
    const viewportTop = viewport?.offsetTop ?? 0
    const viewportBottom = viewportTop + (viewport?.height ?? innerHeight)
    const maxLeft = document.documentElement.clientWidth - width - 8
    const center = Math.max(8, Math.min(word.left + (word.width - width) / 2, maxLeft))
    const above = word.top - height - 6
    const below = word.bottom + 6
    const middle = word.top + (word.height - height) / 2
    const minTop = Math.max(viewportTop, bounds.top) + 4
    const maxTop = Math.min(viewportBottom, bounds.bottom) - height - 4
    const right = Math.max(word.right + 2, Math.min(word.right + 6, maxLeft))
    const candidates = [[center, above], [center, below], [right, middle], [word.left - width - 6, middle],
      [right, middle + 4], [maxLeft, below]]
      .filter(([x, y]) => x >= 8 && x <= maxLeft && y >= minTop && y <= maxTop)
    const avoids = (selector: string) => {
      const boxes = Array.from(host.querySelectorAll(selector), el => {
        if (!el.matches('summary, .turn-task, .study-task')) return el.getBoundingClientRect()
        // Leave empty space beside full-width labels available for the tooltip.
        const range = document.createRange()
        range.selectNodeContents(el)
        return range.getBoundingClientRect()
      })
      return ([x, y]: number[]) => !boxes.some(rect =>
        rect.right > x && rect.left < x + width && rect.bottom > y && rect.top < y + height)
    }
    const gaps = candidates.filter(avoids('.kreol-word'))
    // The sentence button spans the row, including the empty space beside the words.
    const clear = gaps.find(avoids('button:not(.reply-listen, .kreol-word), input, summary, label, small, .study-line strong, .turn-task, .study-task'))
    const [left, top] = clear ?? gaps[0] ?? candidates[0] ?? [center, minTop]
    tip.style.left = `${left}px`
    tip.style.top = `${top}px`

    const controller = new AbortController()
    const options = { capture: true, signal: controller.signal }
    const close = () => dismiss(null)
    const outside = (event: Event) => { if (event.target !== anchor) close() }
    document.addEventListener('pointerdown', outside, options)
    document.addEventListener('click', outside, options)
    document.addEventListener('focusin', outside, options)
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      close()
    }, options)
    window.addEventListener('scroll', close, options)
    window.addEventListener('resize', close, options)
    viewport?.addEventListener('scroll', close, options)
    viewport?.addEventListener('resize', close, options)
    return () => controller.abort()
  }, [anchor, host, dismiss])

  return createPortal(<span ref={ref} id="word-meaning" role="tooltip" lang="en">{meaning}</span>, host)
}
