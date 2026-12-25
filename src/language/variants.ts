type VariantPair = {
  first: string
  second: string
  firstLabel: string
  secondLabel: string
  note: string
}

// Lesson contexts and phrasing: src/game/content and src/campaign/packs.
// Akademi Kreol Morisien, Gramer Kreol Morisien §§3.2.1–2 (ou/to/twa), 4.1.2 (finn/’nn):
// https://education.govmu.org/Documents/Documents/Publications/GRAMER%20KREOL%20MORISIEN%202211.pdf
// Everyday greetings and replies: https://www.uom.ac.mu/index.php/life-in-mauritius
// https://sortir.mu/en/guide/lexique-kreol-morisien-mots-essentiels
export const variants: Record<string, VariantPair> = {
  'beginner-open': {
    first: 'Ki manier?', second: 'Ki manier ou ete?',
    firstLabel: 'Quick greeting', secondLabel: 'With a new acquaintance',
    note: 'Ki manier works on its own. Adding ou ete addresses the person directly and respectfully.',
  },
  'beginner-return': {
    first: 'Mo bien osi.', second: 'Mwa osi mo bien.',
    firstLabel: 'Simple reply', secondLabel: 'Emphasis on “me too”',
    note: 'Start with mwa osi to echo what the other person just said.',
  },
  'beginner-news': {
    first: 'Ki nouvel?', second: 'Ki ena de nouvo?',
    firstLabel: 'Quick catch-up', secondLabel: 'Longer question',
    note: 'Ki nouvel asks for news. Ki ena de nouvo asks what’s new.',
  },
  'beginner-table-name': {
    first: 'Kouma ou apele?', second: 'Ki ou nom?',
    firstLabel: 'What are you called?', secondLabel: 'What’s your name?',
    note: 'Both use ou, a common choice when you first meet someone.',
  },
  'beginner-table-home': {
    first: 'Kot ou reste?', second: 'Ou res kot?',
    firstLabel: 'Where first', secondLabel: 'Where last',
    note: 'Listen for reste at the end of the question and res before kot.',
  },
  'beginner-follow-up': {
    first: 'Kot ou travay aster?', second: 'Kot to travay aster?',
    firstLabel: 'With a new neighbour', secondLabel: 'With a friend',
    note: 'Use to if you already speak to each other as friends. Aster means “now”.',
  },
  'beginner-leave-tomorrow': {
    first: 'A demin!', second: 'Nou zwenn demin!',
    firstLabel: 'Short goodbye', secondLabel: 'Mention the meeting',
    note: 'Both mean “See you tomorrow!” Nou zwenn says you’ll meet.',
  },
  'beginner-repeat': {
    first: 'Ou kapav repete, silvouple?', second: 'Repete, silvouple.',
    firstLabel: 'As a question', secondLabel: 'Direct request',
    note: 'Ou kapav asks “Can you?” Silvouple keeps the shorter request polite too.',
  },
  'beginner-door': {
    first: 'Mo kapav rantre?', second: 'Eski mo kapav rantre?',
    firstLabel: 'Everyday', secondLabel: 'With eski',
    note: 'Your voice can signal the question. Eski makes it clear from the first word.',
  },
  'beginner-pen-return': {
    first: 'Ala ou plim, mersi.', second: 'Ala to plim, mersi.',
    firstLabel: 'With a new neighbour', secondLabel: 'With a friend',
    note: 'Ala means “here’s”. Before plim, ou and to both mean “your”.',
  },
  'beginner-bag-help': {
    first: 'Ou kapav ed mwa, silvouple?', second: 'Ou kapav donn mwa enn koudme, silvouple?',
    firstLabel: 'Help me', secondLabel: 'Give me a hand',
    note: 'Donn mwa enn koudme asks for a hand with a task. Both use ou with a passer-by.',
  },
  'home-routine-tea': {
    first: 'Mo bwar dite toule gramatin.', second: 'Toule gramatin mo bwar dite.',
    firstLabel: 'Habit first', secondLabel: 'Time first',
    note: 'Put toule gramatin first to highlight that you do this every morning.',
  },
  'home-routine-leave': {
    first: 'Ki ler nou bizin ale?', second: 'Nou bizin al ki ler?',
    firstLabel: 'Time first', secondLabel: 'Time last',
    note: 'Ale stands at the end. Use al before ki ler when you ask for the time last.',
  },
  'home-routine-wait': {
    first: 'Si mo pare boner, mo pou atann twa deor.', second: 'Mo pou atann twa deor si mo pare boner.',
    firstLabel: 'Condition first', secondLabel: 'Offer first',
    note: 'Si means “if”. With a friend, “I’ll wait for you” is mo pou atann twa.',
  },
  'home-chores-dishes': {
    first: 'To kapav lav lasiet, silvouple?', second: 'Lav lasiet, silvouple.',
    firstLabel: 'Ask a sibling', secondLabel: 'Direct request',
    note: 'To shows you’re close. Silvouple adds “please” to either request.',
  },
  'home-power-neighbour': {
    first: 'Ou ena kouran kot ou?', second: 'To ena kouran kot twa?',
    firstLabel: 'With a new neighbour', secondLabel: 'With a close neighbour',
    note: 'Ou stays the same in both places. With a friend, start with to and use kot twa for “at your place”.',
  },
  'home-leak-water': {
    first: 'Mo finn koup delo.', second: 'Mo’nn koup delo.',
    firstLabel: 'Full form', secondLabel: 'Contracted form',
    note: 'Mo’nn is short for mo finn. Both tell the plumber the water is off and are equally polite.',
  },
  'beginner-host-food': {
    first: 'Kari-la bien bon.', second: 'Kari-la vremem bon.',
    firstLabel: 'Very good', secondLabel: 'Really good',
    note: 'Bien and vremem both strengthen the compliment when they come before bon.',
  },
  'intermediate-meal-menu': {
    first: 'Ki ena pou manze zordi?', second: 'Ki zot ena pou manze zordi?',
    firstLabel: 'Ask what’s available', secondLabel: 'Ask the staff',
    note: 'Add zot to ask the people behind the counter what they have today.',
  },
  'intermediate-meal-rice': {
    first: 'Kari pwason avek diri, silvouple.', second: 'Kari pwason ek diri, silvouple.',
    firstLabel: 'With avek', secondLabel: 'With ek',
    note: 'Both link the fish curry to the rice you want with it.',
  },
  'intermediate-meal-chilli': {
    first: 'Met pima-la apar, silvouple.', second: 'Pima apar, silvouple.',
    firstLabel: 'Full request', secondLabel: 'Quick order',
    note: 'Apar means “on the side”. At the counter, you can leave out met and still get the chilli separately.',
  },
  'intermediate-bargain-pair': {
    first: 'Komie sa de nat-la fer ansam?', second: 'Komie pou sa de nat-la ansam?',
    firstLabel: 'What’s the total?', secondLabel: 'How much for both?',
    note: 'Fer ansam asks what the mats come to together. Komie pou asks the price directly.',
  },
  'intermediate-route-post': {
    first: 'Kot lapos ete?', second: 'Kot lapos?',
    firstLabel: 'Full question', secondLabel: 'Quick question',
    note: 'Kot already asks “where”, so you can leave out ete when asking for the post office.',
  },
  'intermediate-route-fork': {
    first: 'Tourn a drwat kot lekol.', second: 'Vir a drwat kot lekol.',
    firstLabel: 'With tourn', secondLabel: 'With vir',
    note: 'Both verbs mean “turn” here. Kot lekol tells you where to turn right.',
  },
  'services-doctor-book': {
    first: 'Mo kapav pran enn randevou avek dokter?', second: 'Mo ti pou kontan pran enn randevou avek dokter.',
    firstLabel: 'Can I…?', secondLabel: 'I’d like to…',
    note: 'Mo ti pou kontan softens the request when you call the clinic.',
  },
  'services-symptoms-pain': {
    first: 'Mo latet fermal.', second: 'Mo gagn mal latet.',
    firstLabel: 'My head hurts', secondLabel: 'I have a headache',
    note: 'The first starts with the part that hurts. The second names the pain: mal latet.',
  },
  'services-hospital-visit': {
    first: 'Mo finn vinn get mo tonton.', second: 'Mo finn vinn rann mo tonton vizit.',
    firstLabel: 'Come to see', secondLabel: 'Pay a visit',
    note: 'Vinn get is a short way to say who you’ve come to visit.',
  },
  'services-exchange-rate': {
    first: 'Komie roupi mo gagne pou enn ero zordi?', second: 'Komie roupi pou enn ero zordi?',
    firstLabel: 'Full question', secondLabel: 'At the counter',
    note: 'At a currency counter, the clerk can follow the question without mo gagne (“I get”).',
  },
  'society-collection-2': {
    first: 'Nou prefer materyel skoler ki kas.', second: 'Nou prefer materyel skoler ki larzan.',
    firstLabel: 'With kas', secondLabel: 'With larzan',
    note: 'Kas and larzan both mean money here. In either case, the group prefers school supplies.',
  },
  'society-shelter-1': {
    first: 'Mo kapav donn enn koudme pou servi dine aswar.', second: 'Mo kapav ede pou servi dine aswar.',
    firstLabel: 'Lend a hand', secondLabel: 'Help',
    note: 'Donn enn koudme is a way to offer practical help, like serving dinner tonight.',
  },
  'society-shelter-2': {
    first: 'Komie repa nou bizin prepare?', second: 'Nou bizin prepar komie repa?',
    firstLabel: 'Count first', secondLabel: 'Count last',
    note: 'Listen for prepare at the end and prepar before komie repa (“how many meals”).',
  },
  'radio-invite': {
    first: 'Ou kapav vinn ar mwa?', second: 'To kapav vinn ar mwa?',
    firstLabel: 'With a new acquaintance', secondLabel: 'With a friend',
    note: 'Ou is common with someone you’ve just met. Use to with a close friend. Ar mwa means “with me” in both.',
  },
  'radio-welcome': {
    first: 'Pa dekwa!', second: 'Pena problem!',
    firstLabel: 'You’re welcome', secondLabel: 'No problem',
    note: 'Both answer a thank-you. Pena problem reassures the person that it was no trouble.',
  },
  'radio-mild': {
    first: 'San pima.', second: 'Pena pima.',
    firstLabel: 'Without chilli', secondLabel: 'There’s no chilli',
    note: 'San describes the meal. Pena says what’s missing from it.',
  },
  'radio-receipt': {
    first: 'Mo finn gagn panie-la.', second: 'Mo’nn gagn panie-la.',
    firstLabel: 'Full form', secondLabel: 'Contracted form',
    note: 'The short ’nn still marks a completed action. Both confirm that the basket arrived.',
  },
}

export function variantsFor(lesson: { id: string }): VariantPair | undefined {
  return variants[lesson.id]
}
