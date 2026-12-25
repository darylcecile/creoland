export const produce = [
  ['mang', 'mango'], ['limon', 'lime'], ['pomdamour', 'tomato'],
  ['zanana', 'pineapple'], ['banann', 'banana'], ['koko', 'coconut'],
] as const
export const numbers = ['', 'enn', 'de', 'trwa', 'kat', 'sink']
const prefixes = ['Donn mwa', 'ouswa', 'ek'] as const

export function marketSegment(prefix: typeof prefixes[number], count: number, name: string) {
  return `${prefix} ${numbers[count]} ${name}`
}

export function kitchenPrompt(target: readonly string[]) {
  return `Met ${target.join(', apre ')}.`
}

const rows = [['lao', 'top'], ['omilie', 'middle'], ['anba', 'bottom']]
const columns = [['agos', 'left'], ['omilie', 'centre'], ['adrwat', 'right']]
export { rows, columns }

export function position(i: number, language: number) {
  const row = rows[Math.floor(i / 3)][language]
  const column = columns[i % 3][language]
  if (i === 4) return column
  return language === 0 ? `${row}, ${column}` : `${row} ${column}`
}

const decorations = ['lamp', 'lanvlop', 'drapo', 'kado'] as const
const decorationNames = { lamp: 'lalanp', lanvlop: 'lanvlop rouz', drapo: 'drapo', kado: 'kado' }
export function festivalPrompt(icon: typeof decorations[number], target: number) {
  return `Met enn ${decorationNames[icon]} ${position(target, 0)}.`
}

export const segaPrompt = 'Ekoute, apre zwe.'
export const replies = {
  market: 'Mersi boukou!', kitchen: 'Li bon!', festival: 'Anou ale!', sega: 'Ou kapav repete?',
}

// The bowl always starts with egg and ends with rice. Record all 20 orders whole.
function kitchenOrders() {
  const prompts: string[] = []
  for (const protein of ['poul', 'pwason']) {
    for (const first of ['karot', 'pomdamour']) {
      const other = first === 'karot' ? 'pomdamour' : 'karot'
      for (const vegetables of [[first], [first, other]]) {
        for (let i = 0; i <= vegetables.length; i++) {
          const middle = [...vegetables]
          middle.splice(i, 0, protein)
          prompts.push(kitchenPrompt(['dizef', ...middle, 'diri']))
        }
      }
    }
  }
  return prompts
}

export const activitySpeech: readonly string[] = [
  ...prefixes.flatMap(prefix => numbers.slice(1).flatMap((_, i) =>
    produce.map(([name]) => marketSegment(prefix, i + 1, name)))),
  'silvouple.',
  ...kitchenOrders(),
  ...decorations.flatMap(icon => Array.from({ length: 9 }, (_, i) => festivalPrompt(icon, i))),
  segaPrompt,
  ...Object.values(replies),
]
