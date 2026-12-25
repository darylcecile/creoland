import { deepStrictEqual, match, ok } from 'node:assert'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { $ } from 'bun'
import { activitySpeech } from '../../src/activities/speech.ts'
import { practice } from '../../src/campaign/packs/index.ts'
import { content } from '../../src/game/content/index.ts'
import { storyOpenings } from '../../src/game/content/openings.ts'
import { practiceTranslations } from '../../src/game/content/practiceLines.ts'
import { residentResponses, residentTranslations } from '../../src/game/content/responses/index.ts'
import { sideTranslations } from '../../src/game/content/sideTranslations.ts'
import { storyTranslations } from '../../src/game/content/translations.ts'
import type { Lesson } from '../../src/game/types.ts'
import meanings from '../../src/language/meanings.json'
import { variants } from '../../src/language/variants.ts'
import { segments, staticSpeech, tokens } from '../../src/pronunciation/segments.ts'
import { hasSpeech } from '../../src/speech.ts'
import index from '../../src/speech-index.json'

function mixedWords(text: string) {
  return segments(staticSpeech(text)).filter(part => part.kreol).flatMap(part => tokens(part.text))
}

deepStrictEqual(mixedWords('“Bonzour! Bienveni!” Walk to the shed. Say “ar mwa”.'),
  ['Bonzour', 'Bienveni', 'ar', 'mwa'])

const words = new Set<string>()
function mixed(text: string) {
  for (const word of mixedWords(text)) words.add(word)
}

function pure(text: string) {
  for (const word of tokens(staticSpeech(text))) words.add(word)
}

let quoteCount = 0
function checkStory(text: string, translations: Readonly<Record<string, string>>) {
  for (const [, quote] of text.matchAll(/“([^”]+)”/g)) {
    ok(translations[quote]?.trim(), `Missing translation: ${quote}`)
    const line = staticSpeech(quote)
    deepStrictEqual(mixedWords(`“${line}”`), tokens(line), `Incomplete Kreol quote: ${quote}`)
    ok(hasSpeech(line), `Missing scripted quote: ${line}`)
    pure(line)
    quoteCount++
  }
}

function checkScriptedLesson(lesson: Lesson, translations: Readonly<Record<string, string>>) {
  lessonWords(lesson)
  checkStory(lesson.explanation, translations)
  for (const answer of lesson.answers) {
    const line = staticSpeech(answer)
    ok(hasSpeech(line), `Missing reply for ${lesson.id}: ${line}`)
  }
}

// Only authored lessons have Kreol replies. Generated crew plans use English.
const lessonIds = new Set<string>()
function lessonWords(lesson: Lesson) {
  lessonIds.add(lesson.id)
  lesson.answers.forEach(pure)
  lesson.choices?.forEach(pure)
  if (lesson.speechText) pure(lesson.speechText)
  mixed(lesson.prompt)
  mixed(lesson.hint)
  mixed(lesson.explanation)
}

for (const lesson of practice) {
  lessonWords(lesson)
  ok(hasSpeech(staticSpeech(lesson.answers[0])), `Missing practice reply: ${lesson.id}`)
  mixed(lesson.context)
  mixed(lesson.topic)
}
ok(hasSpeech('Mo bien kontan to tablo.'), 'Missing painting reply for beginner-art-colour')
for (const [line, translation] of Object.entries(practiceTranslations)) {
  ok(translation.trim(), `Missing practice translation: ${line}`)
  ok(hasSpeech(staticSpeech(line)), `Missing practice line: ${line}`)
  pure(line)
}
for (const [id, response] of Object.entries(residentResponses)) {
  ok(lessonIds.has(id), `Unknown practice in resident responses: ${id}`)
  checkStory(response, residentTranslations)
}
for (const turns of Object.values(storyOpenings)) {
  for (const turn of turns ?? []) {
    checkScriptedLesson(turn.lesson, storyTranslations)
    mixed(turn.text)
    checkStory(turn.text, storyTranslations)
  }
}
for (const quest of content.quests) {
  const translations = quest.kind === 'side' ? sideTranslations : storyTranslations
  for (const step of quest.steps) {
    checkStory(step.dialogue, translations)
    if (step.lesson) checkScriptedLesson(step.lesson, translations)
    mixed(step.dialogue)
    mixed(step.objective)
  }
}
for (const npc of content.npcs) {
  mixed(npc.greeting)
  pure(`Mo apel ${npc.name}. Kouma ou apele?`)
}
activitySpeech.forEach(pure)

for (const [id, { first, second }] of Object.entries(variants)) {
  ok(lessonIds.has(id), `Unknown lesson in register variants: ${id}`)
  for (const form of [first, second]) {
    ok(hasSpeech(form), `Missing register variant for ${id}: ${form}`)
    pure(form)
  }
}

// The first TSV column is the authored text. The second is only for synthesis.
const output = await $`bun tools/speech/phrases.ts`.text()
const phrases = output.trim().split('\n').map(line => line.split('\t')[0])
const missing = [...new Set([...phrases, ...words])].filter(text => !hasSpeech(text))
ok(!missing.length, `Missing speech for ${missing.length} entries:\n${missing.join('\n')}`)

const dictionary: Record<string, string> = meanings
const tappable = Object.keys(index).filter(key => tokens(key)[0] === key)
const missingGlosses = tappable.filter(key => !dictionary[key]?.trim())
ok(!missingGlosses.length, `Missing word meanings: ${missingGlosses.join(', ')}`)

const clips = new Set(Object.values(index))
const files = readdirSync('public/speech').filter(name => name.endsWith('.mp3'))
const orphans = files.filter(name => !clips.has(`speech/${name}`))
ok(!orphans.length, `Unindexed MP3 files: ${orphans.join(', ')}`)
for (const path of clips) {
  match(path, /^speech\/[^/]+\.mp3$/)
  const file = statSync(`public/${path}`)
  ok(file.isFile() && file.size > 0, `Expected a nonempty MP3: ${path}`)
}

const notice = readFileSync('public/speech/NOTICE.txt', 'utf8')
match(notice, /facebook\/mms-tts-mfe/)
match(notice, /creativecommons\.org\/licenses\/by-nc\/4\.0\//)
console.log(`${quoteCount} translated quotes, ${tappable.length} word meanings, ${phrases.length} speech entries, ${Object.keys(variants).length} register pairs, ${words.size} catalogue words, ${clips.size} nonempty MP3 files and model attribution checked`)
