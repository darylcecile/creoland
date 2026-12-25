import { variants } from '../language/variants'
import { ListenButton } from '../practice'
import { Kreol } from '../pronunciation'
import './variants.css'

function VariantLine({ label, text }: { label: string; text: string }) {
  return <div className="variant-line">
    <div><small>{label}</small><Kreol text={text} /></div>
    <ListenButton text={text} />
  </div>
}

export function Variants({ lessonId }: { lessonId: string }) {
  const pair = variants[lessonId]
  if (!pair) return null

  return <details key={lessonId} className="variants">
    <summary>Another way to say it</summary>
    <VariantLine label={pair.firstLabel} text={pair.first} />
    <VariantLine label={pair.secondLabel} text={pair.second} />
    <small>{pair.note}</small>
  </details>
}
