// bun tools/speech/phrases.ts > "$MFE/phrases.tsv"
import { activitySpeech } from '../../src/activities/speech'
import { practice } from '../../src/campaign/packs'
import { content } from '../../src/game/content'
import { storyOpenings } from '../../src/game/content/openings'
import { practiceTranslations } from '../../src/game/content/practiceLines'
import type { Lesson } from '../../src/game/types'
import { variants } from '../../src/language/variants'
import { segments, staticSpeech, storyQuotes, tokens } from '../../src/pronunciation/segments'
import { readFileSync } from 'node:fs'

const phrases = new Set<string>()
const words = new Map<string, string>()

function addWords(text: string) {
  for (const token of tokens(staticSpeech(text))) {
    if (token.toLowerCase() !== 'nn') words.set(token.toLowerCase(), token)
  }
}

function mixed(text: string) {
  for (const part of segments(staticSpeech(text))) {
    if (part.kreol) addWords(part.text)
  }
}

function add(text?: string) {
  if (!text) return
  const phrase = staticSpeech(text).normalize('NFC').replace(/\s+/g, ' ')
  if (!phrase) return
  phrases.add(phrase)
  addWords(phrase)
}

function lessonText(lesson: Lesson, includeAlternatives = false) {
  add(lesson.speechText)
  if (includeAlternatives) lesson.answers.forEach(add)
  else {
    add(lesson.answers[0])
    lesson.answers.forEach(addWords)
  }
  lesson.choices?.forEach(add)
  mixed(lesson.prompt)
  mixed(lesson.hint)
  mixed(lesson.explanation)
}

for (const line of readFileSync(new URL('./starter.tsv', import.meta.url), 'utf8').split('\n')) add(line.split('\t')[0])
for (const phrase of activitySpeech) add(phrase)
for (const pair of Object.values(variants)) {
  add(pair.first)
  add(pair.second)
  mixed(pair.note)
}
for (const line of Object.keys(practiceTranslations)) add(line)
const spokenAlternatives = new Set(['advanced-childhood-3', 'nature-cleanup-1', 'beginner-art-colour'])
for (const lesson of practice) {
  lessonText(lesson, spokenAlternatives.has(lesson.id))
  mixed(lesson.topic)
  mixed(lesson.context)
}
for (const turns of Object.values(storyOpenings)) {
  for (const turn of turns ?? []) {
    lessonText(turn.lesson, true)
    mixed(turn.text)
  }
}
for (const quote of storyQuotes) add(quote)
const story = new Set<string>()
for (const quest of content.quests) {
  for (const step of quest.steps) {
    if (step.lesson) lessonText(step.lesson, true)
    for (const line of [step.dialogue, step.lesson?.explanation ?? '']) {
      for (const sentence of line.split(/[“”]|(?<=[.!?])\s+/)) story.add(sentence.trim())
    }
    mixed(step.objective)
    mixed(step.dialogue)
  }
}
for (const npc of content.npcs) {
  add(`Mo apel ${npc.name}. Kouma ou apele?`)
  // Island greetings start with one Morisyen sentence, then switch to English.
  add(npc.greeting.split(/(?<=[.!?])\s+/, 1)[0])
  mixed(npc.greeting)
}
for (const item of content.items) {
  if (item.kind === 'food') add(item.name)
  else mixed(item.name)
  mixed(item.description)
}
for (const site of [...content.discoveries, ...content.districts]) mixed(site.description)

// Static PersonalReply examples and labels. Never read learner drafts or profiles.
for (const line of [
  'Kot ou sorti?', 'Mo sorti…', 'Rodrig', 'Mo sorti Moris.', 'A, bienveni kot nou!',
  'Ki ou kontan manze?', 'Mo kontan…', 'Briyani', 'Mo kontan gato pima.', 'Ayo, aster mo pe gagn fin!', 'Mersi!',
  'Ki son ou pli kontan?', 'Mo pli kontan…', 'Bri lapli', 'Mo pli kontan son ravann.', 'Mwa, mo pli kontan son ravann-la!',
  'Séga', 'ravann', 'maravann', 'triyang', 'bol renversé', 'Divali', 'rangoli', 'Nou lavwa', 'Ekoute avan',
]) add(line)

// Selected Kreol sentences from bilingual dialogue. Never interpolate a player name.
for (const line of [
  'Ou anvi ed mwa?', 'Ou tann sa?', 'Li ti repar bato mo papa.', 'Wi, anou ale!',
  'Mo rapel sa!', 'Samem sa!', 'Mo pe gagn fin!', 'Mank enn!', 'Ou rapel premie zour-la?',
  'Mo apel Jo.', 'Kouma mo kapav ed ou?', 'Mo apel Pia.', 'Komie ou bizin?',
  'Bonzour, mo apel Yann.', 'Mo kapav ed ou?', 'Bazar akote larivier.',
  'Mo tourn a drwat apre pon?', 'Ou kapav kit laklos-la kot Elsa?', 'Ki ou anvi garde?',
  'Lasal lib avan midi.', 'Anba lavarang ouswa dan lasal?', 'Mo apel Noor.',
  'Premie bis: bazar, wit-er.', 'Deziem bis: lepor, nef-er.', 'Ou pe pran premie bis-la?',
  'Ki ler?', 'Bonzour, mo apel Jay.', 'Li ti zwe avan li ti sante?', 'Mo apel Dan.',
  'A midi, masinn-la arete.', 'Plis siro.', 'Gard kanel dan enn bokal ferme.', 'Kot nou gard kanel?',
]) if (story.has(line)) add(line)
add('Mo apel')
add('Kouma ou apele?')

// Expand numbers and letter names, and approximate sounds outside the MMS alphabet.
const pronunciations: Record<string, string> = {
  2: 'de', 3: 'trwa', 7: 'set', 10: 'diz', 12: 'douz', mm: 'milimet',
  'N I L A': 'enn i el a', L: 'el', CV: 'se ve', SMS: 'es em es',
  Chinatown: 'tsayna tawn', Bhojpouri: 'bozpouri', Match: 'mats',
  Jo: 'Zo', Luc: 'Lik', Jay: 'Dze', Claude: 'Klod', Raj: 'Raz', Jules: 'Zil',
  Nico: 'Niko', Chris: 'Kris', Jade: 'Zad', Camille: 'Kamiy', Marcel: 'Marsel',
  Joey: 'Dzoey', Jean: 'Zan', Florence: 'Florans', Dominique: 'Dominik', Jess: 'Dzes',
  Iqbal: 'Ikbal', Vijay: 'Vizay', Yanick: 'Yanik', Charlie: 'Sarli', Pascal: 'Paskal',
  Gateaux: 'gato', piments: 'pima', merci: 'mersi', gauche: 'gos', coco: 'koko',
  quoi: 'kwa', bocal: 'bokal', Bhojpuri: 'bozpouri', N: 'enn', 'N-I-L-A': 'enn i el a',
  trois: 'trwa', 'mer-see': 'mersi', bonzoor: 'bonzour', piment: 'pima', piman: 'pima',
  lamp: 'lalanp', vert: 'ver', Lakloss: 'laklos', zoue: 'zwe',
}

// Keep the original spelling in column one for lookup.
for (const word of words.values()) phrases.add(word)
const readings = new Map(Object.entries(pronunciations).map(([word, sound]) => [word.toLowerCase(), sound]))
for (const phrase of [...phrases].sort()) {
  const spoken = phrase.normalize('NFD').replace(/\p{M}/gu, '').replace(/œ/gi, 'e')
    .replace(/\b20(?=\s+an\b)/gi, 'vint').replace(/\b20\b/g, 'vin')
    .replace(/\b(?:N[ -]I[ -]L[ -]A|mer-see|\w+)\b/gi, word => readings.get(word.toLowerCase()) ?? word)
    .replace(/^koko$/i, 'ko-ko') // MMS merges the syllables when the word stands alone.
  if (/\d/.test(spoken)) throw new Error(`Missing number pronunciation: ${phrase}`)
  console.log(spoken === phrase ? phrase : `${phrase}\t${spoken}`)
}
