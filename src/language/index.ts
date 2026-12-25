// Fold regular spelling differences. Keep vowel contrasts and doubled n (fin/finn).
function sounds(text: string): string {
  return text.toLowerCase().normalize('NFC')
    .replaceAll('ç', 's')
    .normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    .replace(/qu(?=[ei])|c(?=[aou])/g, 'k')
    .replace(/ou/g, 'u')
    .replace(/([bcdfghjklmnpqrstvz])y(?=[aeiou])/g, '$1i')
}

// Keep less regular correspondences local to the word. For example, French
// j gives z in bonzur, but j and z are not interchangeable in every loanword.
const spellings = new Map<string, readonly string[]>()
for (const group of [
  'bonzur bonjour', 'bonswar bonsoir', 'sali salut',
  'mersi merci', 'boukou beaucoup boku', 'silvouple siouple silvousplait silvouplait sivouple sivouplait',
  'wi oui', 'bien byin', 'manier maniere manye', 'twa toi', 'mwa moi', 'apel appelle appel',
  'kontan content contant', 'kot cote', 'sorti sortie', 'ale alle aller',
  'finn fine', 'problem probleme', 'konpran comprend comprends kompran',
  'kapav kav capave', 'repete repeter', 'moman moment', 'komie combien komien',
  'twalet toilette toilettes', 'delo deleau dilo', 'gagn gagne', 'fin faim',
  'swaf soif', 'manze manger manje', 'manz manj', 'dibien dibyin',
  'pli plus', 'tar tard', 'demin dime demain', 'nwit nuit', 'wit uit', 'bonn bonne',
  'lakaz lacase lakaze', 'laboutik laboutique', 'marse marche marcher',
  'bizin bizen', 'fer faire', 'vinn vine', 'kreol creole kreole', 'morisien mauricien',
]) {
  const forms = [...new Set(group.split(' ').map(sounds))]
  for (const form of forms) spellings.set(form, forms)
}

// Only expand the perfect marker after a matching pronoun or negation.
// A standalone word such as tonn must keep its own meaning.
for (const prefix of ['mo', 'to', 'li', 'nou', 'ou', 'pa'].map(sounds)) {
  spellings.set(prefix + 'finn', ['finn', 'fine', 'inn', 'nn'].map(marker => prefix + marker))
}
spellings.set('zotfinn', ['zotfinn', 'zotfine', 'zotinn'])

// Compare digit groups before ignoring punctuation or spaces between words.
// This keeps 5.00, 5 00 and -500 distinct from 500.
function numerals(text: string): string {
  const tokens = text.match(/(?:[+−-]\s*)?(?:[.,]\d+|\d+(?:[.,:/]\d+)*)/g) ?? []
  return tokens.join('|').replace(/\s/g, '')
}

// Only the lesson defines the words. Match their possible spellings in order,
// even across spaces or apostrophes (e.g. s'il vous plaît, mope alé).
function matchesPhrase(reply: string, phrase: string): boolean {
  let offsets = new Set([0])
  const words = sounds(phrase)
    .replace(/\bsi u ple\b/g, 'siuple')
    .replace(/\b(mo|to|li|nu|u|pa) (?:finn|inn|nn)\b/g, '$1finn')
    .replace(/\bzot (?:finn|inn)\b/g, 'zotfinn')
  for (const word of words.split(' ')) {
    const next = new Set<number>()
    for (const form of spellings.get(word) ?? [word]) {
      for (const offset of offsets) {
        if (reply.startsWith(form, offset)) next.add(offset + form.length)
      }
    }
    if (!next.size) return false
    offsets = next
  }
  return offsets.has(reply.length)
}

/** Grade typed replies only. Keep the teaching form first in accepted. */
export function matchesReply(input: string, accepted: readonly string[]): boolean {
  const reply = sounds(input).replaceAll(' ', '')
  const numbers = numerals(input)
  return reply.length > 0 && accepted.some(phrase => numbers === numerals(phrase) && matchesPhrase(reply, phrase))
}
