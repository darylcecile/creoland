import { strictEqual } from 'node:assert'
import { matchesReply } from '../../src/language/index.ts'

const examples: [string, string[], boolean][] = [
  ['Bonjour !', ['Bonzur'], true],
  ['bon zour', ['Bonzur'], true],
  ['Mo byin, merci', ['Mo bien.', 'Mo bien, mersi.'], true],
  ['mo content', ['Mo kontan'], true],
  ['mo pé alé', ['Mo pe ale'], true],
  ['Mope aller', ['Mo pe ale'], true],
  ['Cot to sortie ?', ['Kot to sorti?'], true],
  ['Delo, s’il vous plaît.', ['Delo silvouple'], true],
  ['Repete, si ou plé.', ['Repete, silvouple.'], true],
  ['Silvouple', ['Si ou ple'], true],
  ['A dimé!', ['A demin!'], true],
  ['Nou pou wit', ['Nou pou uit.'], true],
  ['Mo’nn koup delo.', ['Mo finn koup delo.'], true],
  ['Monn koup delo.', ['Mo finn koup delo.'], true],
  ['Nou finn fini.', ["Nou'nn fini."], true],
  ['Li inn vini.', ['Li finn vini.'], true],
  ['Mo pa’nn konpran.', ['Mo pa finn konpran.'], true],
  ['Zot inn vini.', ['Zot finn vini.'], true],
  ['To’nn koup delo.', ['Mo finn koup delo.'], false],
  ['Mo pa’nn koup delo.', ['Mo finn koup delo.'], false],
  ['Mo koup delo.', ['Mo finn koup delo.'], false],
  ['Mo gagn finn.', ['Mo gagn fin.'], false],
  ['To finn', ['tonn'], false],
  ['500gram exak!', ['500 gram exak.'], true],
  ['5.00 gram exak.', ['500 gram exak.'], false],
  ['5 00 gram exak.', ['500 gram exak.'], false],
  ['Mo ena −20 an.', ['Mo ena 20 an.'], false],
  ['Mo ena 2,0 an.', ['Mo ena 20 an.'], false],
  ['Merci beaucoup', ['Mersi boukou'], true],
  ['mo pa kontan', ['Mo kontan'], false],
  ['mo ti pe ale', ['Mo pe ale'], false],
  ['mo pou ale', ['Mo pe ale'], false],
  ['mo bien merci', ['Mo bien'], false],
  ['to', ['Mo'], false],
  ['?!', [''], false],
]

for (const [input, answers, expected] of examples) {
  strictEqual(matchesReply(input, answers), expected, `${input} against ${answers.join(' / ')}`)
}
console.log(`${examples.length} typed reply examples passed`)
