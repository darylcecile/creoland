import type { Lesson, QuestStep } from '../types'
import { discoveries, npcs } from './island'

export function at(id: string, objective: string, dialogue: string, lesson?: Lesson): QuestStep {
  const npc = npcs.find(person => person.id === id)
  const location = npc ?? discoveries.find(site => site.id === id)
  if (!location) throw new Error(`Unknown story target: ${id}`)
  return { districtId: location.districtId, target: { kind: npc ? 'npc' : 'discovery', id }, objective, dialogue, lesson }
}

export function pick(id: string, prompt: string, choices: string[], correct: number, hint: string, explanation: string, speechText?: string): Lesson {
  return { id: `radio-${id}`, mode: 'choice', prompt, choices, answers: [choices[correct]], hint, explanation, speechText }
}

const replyChoices: Partial<Record<string, [position: 0 | 1 | 2, first: string, second: string]>> = {
  forecast: [1, 'Lapli pou arete?', 'Lapli pou koumanse?'],
  departure: [2, 'Kot bis-la pou ale?', 'Ki ler bis-la pou arive?'],
  second: [0, 'Wi, mo pou pran premie bis-la.', 'Non, mo pa pou pran bis.'],

  fruit: [0, 'Enn banann, silvouple.', 'Trwa banann, silvouple.'],
  sighting: [2, 'Mo finn trouv de eron.', 'Mo pa finn trouv okenn eron.'],
  receipt: [1, 'Mo finn avoy panie-la.', 'Mo pe atann panie-la.'],
  green: [2, 'Dite nwar', 'Dite nwar ek dite ver'],
  reason: [1, 'Parski lapli inn arete.', 'Parski yer ti ena plis lapli.'],
  custom: [2, 'San siro, san glason.', 'Mwins siro, mwins glason.'],
  off: [0, 'Non, desann kot premie bistop-la.', 'Wi, desann kot trwaziem bistop-la.'],
  jar: [1, 'Dan enn bokal ouver.', 'Dan enn sak ferme.'],
  available: [0, 'Ou lib demin a sink-er?', 'Ou lib zordi a set-er?'],
}

export function write(id: string, prompt: string, answers: string[], hint: string, explanation: string): Lesson {
  const options = replyChoices[id]
  if (options) {
    const [position, ...choices] = options
    choices.splice(position, 0, answers[0])
    return { id: `radio-${id}`, mode: 'choice', prompt, choices, answers, hint, explanation }
  }
  return { id: `radio-${id}`, mode: 'type', prompt, answers, hint, explanation, speechText: answers[0] }
}
