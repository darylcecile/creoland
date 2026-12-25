import { activitySpeech } from '../activities/speech'
import { practice } from '../campaign/packs'
import { content } from '../game/content'
import { storyOpenings } from '../game/content/openings'
import { residentResponses } from '../game/content/responses'
import { variants } from '../language/variants'

// The contracted completed-action marker attaches to a pronoun or to negative pa.
export const wordPattern = /(?:mo|to|ou|li|nou|zot|pa)['’]nn(?![\p{L}\p{M}])|\p{L}[\p{L}\p{M}]*(?:[-‐‑]\p{L}[\p{L}\p{M}]*)*/giu

export function tokens(text: string): string[] {
  return text.match(wordPattern) ?? []
}

// Only these terms can stand alone in English narration. In particular, a word
// appearing in a correct answer does not by itself make it a glossary term.
const glossary = new Set(tokens(`
  mo’nn to’nn ou’nn li’nn nou’nn zot’nn pa’nn kav vremem gagne larzan vir zanana lalanp lalanp-la tiket-la pwa
  de-z-an bistop-la taxi-trin taxi-trin-la
  aniverser balie-la bistop glason glisan kanel kovil kanwar lalign lannwit lanti lasiet nouvel ot-vwa pantalon paz-la relir sal-debin sink-san tors
  abitie adrwat agos akeyir akote akoz aksepte al ala ale ale-retour aler alerzik alim alo alor alouda amene amenn
  anana anba anbal anfas ankor anou anplis anprinte anrezistre anrezistreman-la ansam antie antou anvi anvole apar
  apel apele apie aprann apre ar aranz arete ariv arive aroz aste aster aswar atann atansion ateri avan avek avoy ayo azordi azout
  bale-la balie banann banann-la bann bato bato-la bazar bes bien bienveni bis bis-la bisiklet biye bizar bizin blan ble blese
  bliye bokal bomarse bon bonswar bonzour bonzur boukou bourzon boutey-la bred briyani bwar bwat bwat-la
  dabitid dabor dakor dalpouri dans dapre dat dat-la de de-la deboute degoute dekote dekwa delo delwil demann demi demin deor
  depi depo depoz deranz dernie deryer desann desin desine desinn deski deswit devan dez deza dezene deziem dholl dibwa
  difikilte dile dilo dimans dimounn dipin dir direk diri dite ditou diz dizef dizwit dokiman donn dousman douz drapo drwat dwa
  ede edmi egalite ek ekonomiz ekout ekoute ekrir ena enn ero eron esanz esey eski eskiz espere ete etiket exak
  faktir faktir-la fami fatige feb fek fele fer ferm fermal ferme fey figir fini finn fles fot foto fraz fraz-la fre frer frir fwa fwa-la
  gagn galoupe gard garde gare gato geri gide giga glise gonfle gos goyav gramatin gran grandi granmer goute
  imel inklir inpe inskrir instriman invit isi kabri kado kalite kamarad kan kann kannapes kapav karant karo karot kart kart-la kas kase
  kask kaskad kat kaye ki kifer kikenn kisann-la kitsoz klas kler klib-la kokin koko kolektif koli-la komann komie kone konn konpran
  konsey konsey-la konsign kont kontan konte kontinie konze korek kosion kot kote koudme koule kouler kouler-la kouma koumans koumanse
  koup koupe kouran kourt kout koute kouvertir koz koze kraz krwar
  la laba labank labwet ladan ladres lafiev lafin lafore laglas lagrin lakaz laklos laklos-la lakoup lakoutir lakwizinn lalam-la lalinn
  lamer lamwatie landrwa-la lang laniverser lantre lanvlop lanwit lao laparol lapli laport laportay lapos larivier lartik lasal lasam
  lasir latet lators latwal lav lavarang lavil lavwa lavwal laz lazele lazourne le ledan lekip lekol lekor lekours lekran lekter lektir
  lema lepor ler leres les letan lev leve levie lexanp li lib likid lili limon lindi linet linz lir lisans lisien liv-la livre lizinn
  lonbraz lontan lopital lor lour lwe
  mang manier mank manz manze maravann marke marse marsan maryaz masinn-la matant materyel mem mem-la mersi mesaz mesaz-la mete midi
  minit mir mo mo-la monte montre mwa mwin mwins nanye nef-er nepli ni nimero nom non nou nouvo nwar nwit oditer olie olye omilie
  orevwar orze osi ou ouswa ouver pa pake pandan panie-la pankor pann papay papie pare parmi parol parski partou pas pase patat pe
  pena perdi personn pey pez pie-la pil pima piman pistas plas plastik plat plezir plen pli plim plis pomdamour pon pon-la pos potab
  pou poul pouse pran prefere premie prenom prepar pret prete pri-la promne propoze prosenn prosin puri pwason pye
  ramas randevou rann ranpli rantre rapel rasinn ravann ravann-la regagn rekile rekont remet repa repar repet repete reponn repoze
  res resi respire reste retar retour retourn retrous reveye revwar rezerv rins ris roupi rouz rouz-la
  sa sagrin sak sakenn samdi samem san sante sante-la sanz sanze sapo sarz se sega sek seki sekwe sel selman semenn semin seo separe
  separeman ser sers servi serviet set-er seve sez si sifon silvouple sink-er sinkant siro sirtou sis siz skoler soley sone sonn sonz
  sorti souvan souy sovsouri swaf swar tablo tal tann tanto tas taxi-la tay telefonn telefonn-la tengn ti tigit tike-la tiket tini tipe
  tipti tir tonbe tou toule toulede tourn tous tousel touzour trakas trankil tranp tranpe travay travers triang triyang tro tron trouv
  trouve trwa trwaziem twa valiz vandredi vaniy vant vedir ver verifie vid vini vinn vit vivan vizit vol volim wi wit-er yer zafer
  zanfan zenn zis ziska zistwar zoli zonion zonn zordi zot zour zour-la zwaye zwazo zwe zwenn
`))

// Keep punctuation inside phrases: e.g. a sentence ending in “to” must not
// borrow the first word of the next sentence to form a Kreol phrase.
const phrases = new Map<string, Set<string>>()
function addPhrase(text: string) {
  const phrase = text.toLowerCase().replaceAll("'", '’').replace(/[^\p{L}\p{M}]+$/u, '')
  const words = tokens(phrase)
  if (words.length < 2) return
  const key = `${words[0]} ${words[1]}`
  const entries = phrases.get(key) ?? new Set<string>()
  entries.add(phrase)
  phrases.set(key, entries)
}

const openings = Object.values(storyOpenings).flatMap(turns => turns ?? [])
// Scripted dialogue and feedback reserve quotes for Kreol speech and signs.
// Match StoryLine's static audio key. Hints can also quote English.
export const storyQuotes = new Set<string>()
export function staticSpeech(text: string) {
  return text.replaceAll(/,?\s*\{name\}/g, '').trim()
}

function collectQuotes(text: string) {
  for (const [, line] of text.matchAll(/“([^”]+)”/g)) {
    storyQuotes.add(staticSpeech(line))
  }
}
for (const { text, lesson } of openings) {
  collectQuotes(text)
  collectQuotes(lesson.explanation)
}
for (const quest of content.quests) {
  for (const step of quest.steps) {
    collectQuotes(step.dialogue)
    if (step.lesson) collectQuotes(step.lesson.explanation)
  }
}
for (const response of Object.values(residentResponses)) collectQuotes(response)
for (const quote of storyQuotes) addPhrase(quote)

for (const lesson of [...practice, ...openings.map(turn => turn.lesson), ...content.quests.flatMap(q => q.steps.map(step => step.lesson))]) {
  if (!lesson) continue
  for (const reply of [...lesson.answers, ...(lesson.choices ?? [])]) addPhrase(reply)
  if (lesson.speechText) addPhrase(lesson.speechText)
}
for (const npc of content.npcs) {
  addPhrase(npc.greeting.split(/[.!?]/, 1)[0])
  addPhrase(`Mo apel ${npc.name}`)
}
for (const item of content.items) if (item.kind === 'food') addPhrase(item.name)
for (const line of activitySpeech) addPhrase(line)
for (const pair of Object.values(variants)) {
  addPhrase(pair.first)
  addPhrase(pair.second)
}

// Dialogue, signs and fragments discussed in lessons, including bilingual
// quotes where the English translation is inside the same quotation marks.
for (const fragment of [
  'mo inn', 'ou inn', 'li inn', 'nou inn', 'zot inn', 'pa inn', 'to inn vini',
  'Bonzour, Jo', 'Sam pa manz pima', 'Mo mama', 'mo tour', 'Get isi', 'a gos', 'a drwat', 'kot Elsa', 'pena problem',
  'Kouma mo kapav ed ou', 'kapav ed', 'ed ou', 'Jo! Li ti repar bato mo papa', 'Elsa konn landrwa-la bien',
  'kit laklos-la', 'kit li', 'pe rod', 'ar mwa',
  'vin minit', 'de trans', 'mal latet', 'son ravann', 'kot Lina', 'bri lapli', 'a, bienveni kot nou', 'ou mama', 'lisans taxi',
  'dan lasal', 'an direk', 'ou tour', 'a diz er', 'diz er', 'lor radio', 'met ravann-la', 'de dholl puri',
  'mo papa', 'gagn fin', 'li ti repar bato mo papa', 'mo apel Dan', 'finn tres', 'mo zwe ravann dan enn group sega',
  'pou Sara', 'kot Sara', 'kot Pia', 'pou ou led', 'enn long', 'bann lamp papie', 'Kouma May', 'so alouda',
  'premie are', 'deziem are', 'trwaziem are', 'ki are', 'group sega', 'a demin', 'a midi', 'dan enn', 'dan larivier',
  'ki dan lenor', 'laniverser Lina', 'to ena', 'ki to desine', 'to leve', 'to anvi', 'an plastik', 'an kreol', 'an esanz',
  'an antie', 'an retar', 'tom an pann', 'dan travay', 'dan mo', 'dan pri-la', 'dan lonbraz', 'enn pie', 'pie dibwa',
  'pli rapid', 'pli long', 'pli tar', 'o pli tar', 'tro tar', 'pli for', 'pa ti per', 'enn per', 'enn lot', 'enn akote lot',
  'lot pies', 'enn bout', 'enn mark', 'so nom', 'so prenom', 'so sapo', 'so figir', 'so tour', 'so par', 'gagn so',
  'al rod', 'vinn get', 'get kouma', 'ed mwa', 'anou met', 'met dekote', 'set kat', 'sink san', 'sink minit',
  'taxi kolektif', 'taxi maron', 'par dimounn', 'par SMS', 'kit lakaz', 'mars lor', 'mars dousman', 'pre ar',
  'mo prop', 'dans lion', 'lantern rouz', 'demann led', 'al anvil', 'siz er', 'séga tipik', 'enn rev', 'zot grander',
  'tro for', 'bien for', 'enn plezir', 'kat set', 'anou al kot Pia', 'Bonzur, mo apel Bo', 'Bonzur, mo apel Noor',
  'to tablo', 'pos to pantalon', 'bonn aniverser', 'dan vin minit', 'atann vin minit', 'a ot-vwa', 'pli boner',
  'pena divan', 'son ravann-la', 'dan plas', 'dan vinn minit', 'anou al dan lasal',
]) addPhrase(fragment)

// Brackets identify just the shared word being taught, never its translation.
const mentions = new Map<string, { before: string; after: string }[]>()
for (const example of [
  '[to] is familiar', 'familiar [to] with', '[to] before laniverser', '[to] before papa', '[to] before a noun',
  '[to] before tablo', '[to] marks the relationship', '[to] and mo refer', 'use [to] and the noun',
  'use [a] before midi', 'shortest version starts with [a].', '[a] pie means', 'a [pie] means',
  'before [an],', 'number and [an].', 'want after [an].', 'use [an] before', '[an] for the language', '[an] introduces',
  '[so] refers', '[so] links', '[so] marks', 'use [so] for', 'and [so] for', 'after [so].', 'mo to [so] when',
  '[me] introduces', '[me] contrasts', '[me], meaning but', 'after [me] (but)', 'use [me] to introduce',
  'facts with [me].', 'observations with [me].', '[for] describes', '[for] for aloud', 'before [for] and ki',
  '[dan] means', '[dan] introduces', '[dan] marks', '[dan] places', '[dan] describes', '[dan] locates', 'use [dan] (in)',
  'listen for [dan] ', 'use [par] to name', '[par] introduces', '[per] counts', 'use [get] for watch', '[get] means',
  '[get] draws', 'use [prefer] ', 'use [ed] before', '[ed] is the short form', 'use [rap] for', 'use [anvil] for',
  'use [kit] ', 'and [kit].', '[kit] takes', 'and [ant] for between', '[ant] introduces', 'put [lot] between',
  'put [madam] before', '[lot] refer to', '[set] is seven', 'after [met].', '[met] gives', '[met] takes',
  'after [plante].', 'before [plant].', '[plant] is the verb', '[plant] acts', 'makes [sink].', '[sink] means 5',
  'and [led].', '[led] is the noun', 'with [tar].', '[tar] means', 'link [vote] and', 'inklir, [pies] and',
  'before [papa].', '[long] describes', '[pie] before a plant', '[prop] stresses', '[desire] describes', '[sap] describes',
  '[rat] means', '[lake] means', '[inn] marks', '[nat] is a mat', '[lank] holds', 'fer with [rev].',
  'include [an].', 'de and [an].', '[pardon]! is', '[gram] gives', '[wit] means', 'with [dan], meaning',
  '[to] means', '[me] means', '[an] means', '[a] means', '[are] means', '[so] means',
  'use [to] with a close friend', 'use [to] if you already', 'ou and [to] both mean', '[to] shows you’re close',
  'start with [to] and use kot twa', 'with a close friend, you can use [to].', 'start with [a] and add', 'slices with [trans],',
  'leave out [met] and', 'listen for [prepare] at the end',
  '[pie] means tree', 'tree with [pie].',
]) {
  const [before, word, after] = example.split(/\[|\]/)
  const contexts = mentions.get(word) ?? []
  contexts.push({ before, after })
  mentions.set(word, contexts)
}

export function segments(text: string): { text: string; kreol: boolean }[] {
  // A quoted name or short reply can also be an English word in ordinary prose.
  if (text.includes('“')) {
    return text.split(/(“[^”]+”)/g).flatMap(part => {
      if (part.startsWith('“') && storyQuotes.has(part.slice(1, -1))) return [{ text: part, kreol: true }]
      return mixedSegments(part)
    })
  }
  return mixedSegments(text)
}

function mixedSegments(text: string) {
  const words = [...text.matchAll(new RegExp(wordPattern))]
  const lower = text.toLowerCase().replaceAll("'", '’')
  const result: { text: string; kreol: boolean }[] = []
  let cursor = 0
  for (let i = 0; i < words.length; i++) {
    const start = words[i].index!
    const word = lower.slice(start, start + words[i][0].length)
    const next = words[i + 1]?.[0].toLowerCase().replaceAll("'", '’')
    const candidates = phrases.get(`${word} ${next}`)
    let last = i
    for (const phrase of candidates ?? []) {
      if (!lower.startsWith(phrase, start)) continue
      const end = start + phrase.length
      let j = last
      while (j + 1 < words.length && words[j + 1].index! < end) j++
      if (words[j].index! + words[j][0].length === end) last = j
    }
    const mentioned = mentions.get(word)?.some(({ before, after }) =>
      lower.endsWith(before, start) && lower.startsWith(after, start + word.length))
    if (last === i && !mentioned && !glossary.has(word)) continue
    if (cursor < start) result.push({ text: text.slice(cursor, start), kreol: false })
    cursor = words[last].index! + words[last][0].length
    result.push({ text: text.slice(start, cursor), kreol: true })
    i = last
  }
  if (cursor < text.length) result.push({ text: text.slice(cursor), kreol: false })
  return result
}
