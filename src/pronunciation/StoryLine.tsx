import { residentTranslations } from '../game/content/responses'
import { sideTranslations } from '../game/content/sideTranslations'
import { storyTranslations } from '../game/content/translations'
import { Bilingual } from './Bilingual'
import { MixedText } from './index'
import './story-line.css'

const translations: Readonly<Record<string, string>> = { ...residentTranslations, ...sideTranslations, ...storyTranslations }

function storyTemplate(text: string, name: string) {
  // Restore direct addresses before parsing: names may contain quotation marks.
  return text.replaceAll(`, ${name}`, (match, index) => {
    const punctuation = text.charAt(index + match.length)
    return /[.!?]/.test(punctuation) ? ', {name}' : match
  })
}

function Direction({ text, name }: { text: string; name: string }) {
  const [before, after] = text.split('{name}')
  return <span className="story-direction"><MixedText text={before} />
    {after !== undefined && <><bdi>{name}</bdi><MixedText text={after} /></>}
  </span>
}

type StoryLineProps = { text: string; name?: string; speaker?: string }

export function StoryLine({ text, name = 'friend', speaker }: StoryLineProps) {
  const script = storyTemplate(text, name)
  const rows = []
  let cursor = 0
  for (const match of script.matchAll(/“([^”]+)”[.,;:!?]*/g)) {
    const part = match[1]
    // A fixed address (e.g. “Bonzour, Jo!”) can also match the player's name.
    const line = Object.hasOwn(translations, part) ? part : part.replace('{name}', () => name)
    if (!Object.hasOwn(translations, line)) continue

    const before = script.slice(cursor, match.index).trim()
    const label = /(?:^|[.!?]\s+)(\p{Lu}[\p{L}’'-]*(?: [\p{L}’'-]+){0,2}):$/u.exec(before)?.[1]
    const direction = label ? before.slice(0, -label.length - 1).trimEnd() : before
    if (direction) rows.push(<Direction key={cursor} text={direction} name={name} />)
    rows.push(<span key={match.index} className="story-turn">
      <Bilingual inline speaker={label ?? speaker} kreol={line} english={translations[line]}
        name={name} audio={line.replace(', {name}', '')} />
    </span>)
    cursor = match.index + match[0].length
  }
  const ending = script.slice(cursor).trim()
  if (ending) rows.push(<Direction key={cursor} text={ending} name={name} />)
  return <span className="story-line" key={text}>{rows}</span>
}
