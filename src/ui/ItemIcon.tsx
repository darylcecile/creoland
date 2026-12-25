import { Icon } from './common'

// Sheet cells are [column, row]. Other items use a HUD icon.
const artwork: Record<string, [number, number] | string> = {
  coconut: [0, 0], banana: [4, 0], juice: [3, 1], puri: [0, 1], fritters: [7, 2],
  guava: 'leaf', tea: [4, 1], alouda: [6, 2], cake: 'bag',
  notebook: 'journal', postcard: [0, 2], badge: 'emblem', recipe: 'journal',
  print: 'leaf', map: [7, 1], patch: 'bike', tape: [3, 2], lamp: [0, 2],
  label: 'leaf', ticket: [1, 2], programme: 'journal', record: 'sound',
}

export function ItemIcon({ itemId }: { itemId: string }) {
  const art = artwork[itemId] ?? 'bag'
  if (typeof art === 'string') return <Icon name={art} />
  const [column, row] = art
  return <span className="sprite item-icon" aria-hidden="true" style={{
    backgroundPosition: `${-32 * column}px ${-32 * row}px`,
  }} />
}
