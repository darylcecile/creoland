import type { Practice } from '../../game/types'

// Original dialogues. See .groundwork/research/game-language.md for the Akademi
// references and the remaining need for Mauritian speaker review.
type Options = [position: 0 | 1 | 2, other: string, another: string]
type Turn = [
  key: string, level: 2 | 3 | 4, skill: string, prompt: string,
  answers: [string, string, ...string[]], hint: string, explanation: string,
  ...activity: ['choice', Options] | ['listen', Options, string] | ['type'] | ['speak'],
]

function scene(key: string, topic: string, context: string, turns: Turn[]): Practice[] {
  return turns.map(([name, level, skill, prompt, answers, hint, explanation, mode, options, stimulus]) => {
    const lesson: Practice = {
      id: `services-${key}-${name}`, topic, context, level, skill, prompt, answers, hint, explanation, mode,
    }
    if (options) {
      const [position, ...choices] = options
      choices.splice(position, 0, answers[0])
      lesson.choices = choices
    }
    if (mode === 'listen') lesson.speechText = stimulus
    if (mode === 'speak') lesson.speechText = answers[0]
    return lesson
  })
}

export const services: readonly Practice[] = [
  ...scene('doctor', "Booking a doctor's appointment", 'You call a clinic to book a visit for yourself before work.', [
    ['book', 2, 'request', 'The receptionist greets you. Ask for an appointment with the doctor.',
      ['Mo kapav pran enn randevou avek dokter?', 'Mo ti pou kontan pran enn randevou avek dokter.'],
      'Use pran enn randevou to make an appointment.', 'Can I make an appointment with the doctor? Mo ti pou kontan is a softer way to ask.',
      'choice', [1, 'Mo ti pou kontan anil mo randevou.', 'Mo deza ena enn randevou avek dokter.']],
    ['patient', 2, 'identify', 'Listen and give the receptionist the detail requested.',
      ['Pou mwa mem.', 'Randevou-la pou mwa.'], 'Listen for kisann-la, which asks about a person.', 'It’s for me. Mem adds emphasis to mwa.',
      'listen', [2, 'Demin gramatin.', 'Avan nef-er.'], 'Pou kisann-la ou pe pran randevou?'],
    ['day', 2, 'schedule', 'Ask whether the doctor is free tomorrow.',
      ['Eski dokter lib demin?', 'Dokter lib demin?', 'Demin dokter lib?'], 'Use lib for available.', 'Is the doctor free tomorrow? Eski introduces a yes-or-no question.', 'type'],
    ['conflict', 3, 'explain', 'The receptionist offers ten tomorrow morning. Explain that you start work at nine.',
      ['Mo koumans travay nef-er.', 'Mo koumans travay a nef-er.', 'Nef-er mo koumans travay.', 'Mo koumans travay 9 er.', 'Mo koumans travay a 9 er.', '9 er mo koumans travay.'], 'Put koumans before travay.', 'I start work at nine. Koumans marks the start of an activity.', 'speak'],
    ['confirm', 3, 'confirm', 'The receptionist finds a slot before work. Confirm the day and time: tomorrow at eight.',
      ['Mo pou vini demin wit-er.', 'Demin mo pou vini wit-er.', 'Mo pou vini demin a wit-er.', 'Mo pou vini demin 8 er.', 'Demin mo pou vini 8 er.', 'Mo pou vini demin a 8 er.', 'Demin wit-er.', 'Demin 8 er.', 'Dakor, demin wit-er.', 'Dakor, demin 8 er.', 'Dakor, mo pou vini demin wit-er.'], 'Wit means eight. Wit-er means eight o’clock.', 'I’ll come tomorrow at eight. Pou goes before the verb.', 'type'],
  ]),

  ...scene('symptoms', 'Describing symptoms', 'Amin plays the nurse as you practise describing a headache at the clinic.', [
    ['pain', 2, 'describe', 'Tell the nurse your head hurts.',
      ['Mo latet fermal.', 'Mo gagn mal latet.'], 'Name the body part before fermal.', 'My head hurts. Latet means head; fermal describes pain.',
      'choice', [0, 'Mo vant fermal.', 'Mo lagorz fermal.']],
    ['onset', 2, 'report', 'Your headache started last night. Listen and answer the nurse.',
      ['Depi yer swar.', 'Mo latet fermal depi yer swar.'], 'Depi introduces the starting point.', 'Since last night. Yer swar combines yesterday with evening.',
      'listen', [1, 'Sirtou devan.', 'Wi, boukou.'], 'Depi kan ou latet fermal?'],
    ['fever', 2, 'deny', '“Ou ena lafiev?” Your temperature is normal. Answer the nurse.',
      ['Mo pena lafiev.', 'Non, mo pena lafiev.', 'Non.', 'Mo pena.', 'Non, mo pena.', 'Pena.', 'Non, pena.'], 'You can answer no or use pena to say you do not have something.', 'I have no fever. Non alone answers the question. Pena is the negative counterpart of ena.', 'type'],
    ['change', 3, 'compare', 'Yesterday the pain was mild. Today it’s severe. Compare the two days for the nurse.',
      ['Zordi mo latet pli fermal ki yer.', 'Mo latet pli fermal zordi ki yer.'], 'Frame the comparison with pli … ki.', 'My head hurts more today than yesterday. Ki introduces the comparison.', 'speak'],
    ['effect', 4, 'explain', 'Tell the nurse you could not sleep because your head hurt.',
      ['Mo pa ti kapav dormi parski mo latet ti fermal.', 'Mo latet ti fermal, alor mo pa ti kapav dormi.'], 'Use pa ti kapav for could not and parski for because.', 'I couldn’t sleep because my head hurt. Pa comes before the past marker ti.',
      'choice', [2, 'Mo ti kapav dormi mem si mo latet ti fermal.', 'Mo latet ti fermal apre ki mo ti dormi.']],
  ]),

  ...scene('pharmacy', 'Visiting the pharmacy', 'Lin plays the pharmacist. You’re collecting medicine for your mother and need help with the label.', [
    ['present', 2, 'offer', 'The pharmacist asks for the doctor’s instructions. Hand over the prescription.',
      ['Ala ordonans-la.', 'Ala ordonans-la, silvouple.', 'Ala ordonans mo mama.', 'Ala li.', 'Bonzour, ala ordonans-la.'], 'Introduce the item with ala.', 'Here is the prescription. Ala draws attention to what you are handing over.', 'type'],
    ['stock', 3, 'request', 'Ask if the pharmacy has all the medicines on the list.',
      ['Eski zot ena tou bann medsinn lor lalis-la?', 'Zot ena tou bann medsinn lor lalis-la?'], 'Use tou bann for all the items.', 'Do you have all the medicines on the list? Zot addresses the pharmacy team.',
      'choice', [2, 'Eski zot ena zis premie medsinn-la?', 'Eski bizin enn lot lalis?']],
    ['recipient', 2, 'identify', 'You have your mother’s prescription. Listen and answer the pharmacist.',
      ['Pou mo mama.', 'Se pou mo mama.'], 'Listen for a question about the recipient.', 'For my mother. Pou plus a person identifies who something is for.',
      'listen', [0, 'Zis enn bwat.', 'Mo pou pey par kart.'], 'Sa bann medsinn-la pou kisann-la?'],
    ['read', 3, 'request', 'Ask the pharmacist to read the label to you.',
      ['Ou kapav lir etiket-la pou mwa?', 'Eski ou kapav lir etiket-la pou mwa?', 'Ou kapav lir etiket-la a ot-vwa pou mwa?', 'Lir etiket-la pou mwa, silvouple.'], 'Use lir for read and pou mwa for me.', 'Can you read the label to me? You can add a ot-vwa to specify reading aloud.', 'speak'],
    ['repeat', 3, 'clarify', 'You missed the end of the label. Ask the pharmacist to repeat the last sentence more slowly.',
      ['Ou kapav repet dernie fraz-la pli dousman?', 'Eski ou kapav repet dernie fraz-la pli dousman?', 'Repet dernie fraz-la pli dousman, silvouple.'], 'Use dernie fraz-la and pli dousman.', 'Can you repeat the last sentence more slowly? Pli modifies the adverb dousman.', 'type'],
  ]),

  ...scene('dental', 'Dental care', 'You’re at the dentist’s office about a sore tooth on the left.', [
    ['tooth', 2, 'describe', 'The dentist asks what brought you in. Describe the pain in one tooth.',
      ['Mo ena enn ledan ki fermal.', 'Enn parmi mo bann ledan fermal.'], 'Use enn for one and ledan for tooth.', 'One of my teeth hurts. Enn singles out one tooth.',
      'choice', [1, 'Tou mo ledan fermal.', 'Mo lagorz fermal.']],
    ['side', 2, 'locate', 'The sore tooth is on the left. Listen and answer the dentist.',
      ['Kote gos.', 'Dan kote gos.', 'Lor kote gos.'], 'Listen for kote with two alternatives.', 'On the left. Gos names the left side; drwat means right.',
      'listen', [2, 'Depi dimans.', 'Kan mo manze.'], 'Li fermal kote gos ouswa kote drwat?'],
    ['trigger', 3, 'describe', 'The dentist asks when the tooth hurts. Explain that drinking cold water triggers the pain.',
      ['Li fermal kan mo bwar delo fre.', 'Kan mo bwar delo fre, li fermal.', 'Kan mo bwar delo fre.', 'Mo ledan fermal kan mo bwar delo fre.'], 'Use kan to connect the pain to the action.', 'It hurts when I drink cold water. Fre follows delo.', 'type'],
    ['explain', 3, 'clarify', 'Before the examination, ask what the dentist is going to do.',
      ['Ki ou pou fer?', 'Ki ou pou fer la?', 'Ki zafer ou pou fer?'], 'Ask ki and put pou before fer.', 'What will you do? Pou signals the next action.', 'speak'],
    ['signal', 4, 'negotiate', 'The dentist suggests a signal before starting. Agree to raise your hand if you need a break.',
      ['Mo pou lev mo lame si mo bizin enn poz.', 'Si mo bizin enn poz, mo pou lev mo lame.'], 'Use si to introduce the condition.', 'I’ll raise my hand if I need a break. Lev means raise when followed by an object.',
      'choice', [0, 'Mo pou lev mo lame apre poz-la.', 'Mo pou dir ou kan mo fini pran mo poz.']],
  ]),

  ...scene('hospital', 'Visiting hospital', 'You’re speaking to the hospital receptionist. Your uncle Ravi is a patient here.', [
    ['visit', 2, 'explain', 'Tell reception you have come to see your uncle.',
      ['Mo finn vinn get mo tonton.', 'Mo finn vinn rann mo tonton vizit.'], 'Use vinn get for come to see.', 'I’ve come to see my uncle. Finn marks a completed arrival.',
      'choice', [2, 'Mo tonton finn vinn get mwa.', 'Mo pe atann mo tonton deor.']],
    ['name', 2, 'identify', 'The clerk needs one detail. Listen and supply it.',
      ['Li apel Ravi.', 'Ravi.', 'Mo tonton apel Ravi.'], 'Listen for apel.', 'His name is Ravi. Li refers back to your uncle.',
      'listen', [1, 'Li dan lasal trwa.', 'Li mo tonton.'], 'Kouma ou tonton apele?'],
    ['hours', 3, 'schedule', 'Ask what time visits start.',
      ['Ki ler vizit koumanse?', 'Ki ler bann vizit koumanse?', 'Ki ler vizit-la koumanse?', 'Vizit koumans ki ler?', 'Bann vizit koumans ki ler?'], 'Start with ki ler and finish with koumanse.', 'What time do visits start? Koumanse takes its long form here at the end.', 'type'],
    ['room', 2, 'locate', 'The clerk says ward three. Ask where ward three is.',
      ['Kot lasal trwa ete?', 'Kot lasal 3 ete?', 'Kotsa lasal trwa ete?', 'Kotsa lasal 3 ete?', 'Kot lasal trwa?', 'Kot lasal 3?', 'Kot li ete?'], 'Put the ward name between kot and ete.', 'Where is ward three? Lasal can refer to a hospital ward.', 'speak'],
    ['wait', 3, 'confirm', 'Visits start at 2 pm. Confirm your plan to wait outside and mention the time.',
      ['Mo pou atann deor ziska de-z-er.', 'Mo pou atann deor ziska 2 er.', 'Mo pou atann deor ziska de zer.'], 'Use deor for outside and ziska for until.', 'I’ll wait outside until two. Ziska sets the end of the wait.', 'type'],
  ]),

  ...scene('help', 'Calling for emergency help', 'Joey plays the operator in a practice call. A cyclist has fallen near the market entrance.', [
    ['call', 2, 'request', 'Ask for an ambulance, please.',
      ['Avoy enn lanbilans, silvouple.', 'Enn lanbilans, silvouple.', 'Silvouple, avoy enn lanbilans.', 'Alo, avoy enn lanbilans, silvouple.', 'Alo, enn lanbilans, silvouple.', 'Ou kapav avoy enn lanbilans, silvouple?'], 'Use avoy to ask someone to send something.', 'Send an ambulance, please. Avoy starts a direct request.', 'speak'],
    ['event', 3, 'report', 'Listen and give the operator the information requested.',
      ['Enn dimounn finn tonbe depi lor so bisiklet.', 'Enn dimounn inn tonbe depi lor so bisiklet.'], 'Listen for finn arive, meaning happened.', 'Someone fell off their bicycle. Depi lor identifies the starting surface.',
      'listen', [0, 'Devan lantre bazar.', 'Mo apel Rani.'], 'Ki finn arive?'],
    ['place', 2, 'locate', 'The market entrance is right behind you. Give the operator your location.',
      ['Mo devan lantre bazar.', 'Mo devan lantre bazar-la.', 'Devan lantre bazar.', 'Devan lantre bazar-la.'], 'Use devan and lantre.', 'I’m in front of the market entrance. Devan gives your position relative to a landmark.', 'type'],
    ['count', 3, 'clarify', 'The operator thinks two people are hurt. Correct the count: only one person is injured.',
      ['Non, zis enn dimounn inn blese.', 'Non, zis enn dimounn finn blese.'], 'Put zis before the number.', 'No, only one person is injured. Zis limits the count.',
      'choice', [1, 'Non, de dimounn inn blese.', 'Non, personn pa finn blese.']],
    ['landmark', 4, 'describe', 'Explain how to find you: you are beside the red van opposite the bank.',
      ['Mo akote kamionet rouz la, anfas labank.', 'Mo anfas labank, akote kamionet rouz la.'], 'Use akote for beside and anfas for opposite.', 'I’m beside the red van, opposite the bank. Rouz follows the vehicle name.',
      'choice', [2, 'Mo anfas kamionet rouz la, akote labank.', 'Mo deryer labank, dan kamionet rouz la.']],
  ]),

  ...scene('parcel', 'Post office parcel', 'Iqbal is at the post office counter. You’re sending a box of books to Rodrigues.', [
    ['send', 2, 'request', 'Present the parcel to the clerk and explain where you want to send it.',
      ['Mo anvi avoy sa koli-la Rodrig.', 'Mo ti pou kontan avoy sa koli-la Rodrig.'], 'Use avoy for send and sa koli-la for this parcel.', 'I want to send this parcel to Rodrigues. Sa … -la points out a specific item.',
      'choice', [0, 'Mo anvi pran enn koli ki sorti Rodrig.', 'Mo anvi avoy sa let-la Rodrig.']],
    ['contents', 2, 'describe', 'Listen and give the postal clerk the relevant detail.',
      ['Ena bann liv ladan.', 'Bann liv.', 'Ena liv ladan.'], 'Listen for dan and the name of the package.', 'There are books inside. Ladan refers to the inside of the parcel.',
      'listen', [2, 'Li pez de kilo.', 'Pou mo kouzin.'], 'Ki ena dan sa koli-la?'],
    ['cost', 2, 'price', 'Ask how much it costs to send the parcel.',
      ['Komie sa koute pou avoy koli-la?', 'Komie pou avoy koli-la?', 'Komie li koute pou avoy koli-la?'], 'Start with komie and use pou avoy.', 'How much does it cost to send the parcel? Pou introduces the service.', 'type'],
    ['speed', 3, 'compare', 'Ask Iqbal if express delivery costs more than standard delivery.',
      ['Eski servis pli rapid la kout pli ser?', 'Servis pli rapid la kout pli ser?'], 'Use pli rapid for faster and pli ser for more expensive.', 'Does the faster service cost more? The two uses of pli compare speed and price.', 'speak'],
    ['track', 4, 'clarify', 'Ask how you can find out whether the parcel has arrived.',
      ['Kouma mo kapav kone si koli-la finn arive?', 'Kouma mo pou kone si koli-la inn arive?', 'Kouma mo kapav kone si koli-la inn arive?'], 'Start with kouma mo kapav kone and use si for whether.', 'How can I tell whether the parcel has arrived? Finn arive marks a completed arrival.', 'type'],
  ]),

  ...scene('account', 'Opening a bank account', 'Yanick plays the bank clerk. You need an account for your salary.', [
    ['open', 2, 'request', 'The clerk asks how they can help. Request a new account.',
      ['Mo ti pou kontan ouver enn kont.', 'Mo anvi ouver enn kont.', 'Mo ti pou kontan ouver enn kont labank.', 'Mo kapav ouver enn kont?', 'Mo anvi ouver enn nouvo kont.', 'Mo ti pou kontan ouver enn nouvo kont.', 'Bonzour, mo ti pou kontan ouver enn kont.', 'Bonzour, mo anvi ouver enn kont.'], 'Use ouver followed by enn kont.', 'I would like to open an account. Ti pou kontan softens a request.', 'type'],
    ['purpose', 3, 'explain', 'Listen and answer the clerk’s question about the account.',
      ['Pou mo gagn mo lapey.', 'Pou resevwar mo lapey.'], 'Listen for kifer. A reason can begin with pou.', 'To receive my pay. Pou mo gagn introduces what you want to achieve.',
      'listen', [1, 'Dan sa labank-la.', 'Lindi gramatin.'], 'Kifer ou anvi ouver enn kont?'],
    ['papers', 3, 'clarify', 'Ask which documents to bring.',
      ['Ki dokiman mo bizin amene?', 'Ki bann dokiman mo bizin amene?'], 'Use ki dokiman and bizin.', 'Which documents do I need to bring? Bizin expresses a requirement.', 'speak'],
    ['missing', 4, 'explain', 'The clerk asks for ID and a utility bill. Explain that you have your ID but the bill is at home.',
      ['Mo ena mo kart idantite, me mo faktir lakaz.', 'Mo kart idantite avek mwa, me mo faktir lakaz.'], 'Link the two facts with me.', 'I have my ID, but my bill is at home. Me introduces a contrast.',
      'choice', [2, 'Mo ena mo faktir, me mo kart idantite lakaz.', 'Mo ena mo kart idantite ek mo faktir avek mwa.']],
    ['return', 3, 'schedule', 'Ask whether you can bring the required utility bill tomorrow.',
      ['Mo kapav amenn faktir-la demin?', 'Eski mo kapav amenn faktir-la demin?', 'Demin mo kapav amenn faktir-la?', 'Mo kapav amenn li demin?', 'Eski mo kapav amenn li demin?'], 'Use amenn before the item and demin for tomorrow.', 'Can I bring the bill tomorrow? Amenn takes the short form before faktir-la.', 'type'],
  ]),

  ...scene('exchange', 'Exchanging currencies', 'At a currency counter, you want rupees for your euros.', [
    ['direction', 2, 'request', 'Ask to change euros into rupees.',
      ['Mo anvi sanz ero an roupi.', 'Mo ti pou kontan sanz ero an roupi.'], 'Put the currency you want after an.', 'I want to change euros into rupees. Sanz means exchange here.',
      'choice', [1, 'Mo anvi sanz roupi an ero.', 'Mo anvi sanz dolar an roupi.']],
    ['amount', 2, 'quantity', 'You have a €50 note to exchange. Politely confirm the amount for the clerk.',
      ['Sinkant ero, silvouple.', '50 ero, silvouple.', 'Silvouple, sinkant ero.'], 'Use sinkant for fifty.', 'Fifty euros, please. Ero stays the same after a number.', 'type'],
    ['rate', 3, 'price', 'Ask how many rupees you get for one euro today.',
      ['Komie roupi mo gagne pou enn ero zordi?', 'Zordi komie roupi mo gagne pou enn ero?', 'Komie roupi pou enn ero zordi?'], 'Begin with komie roupi and include pou enn ero.', 'How many rupees do I get for one euro today? Pou links the two amounts.', 'speak'],
    ['notes', 3, 'choose', 'You need small notes for bus fares. Listen and tell the clerk which notes you prefer.',
      ['Mo prefer bann ti biye.', 'Bann ti biye, silvouple.'], 'Listen for biye in the clerk’s alternatives.', 'I prefer small notes. Ti before biye refers to a low denomination.',
      'listen', [0, 'Mo prefer pey par kart.', 'Mo prefer vini demin.'], 'Ou prefer bann gro biye ouswa bann ti biye?'],
    ['check', 4, 'confirm', 'Before you leave, ask the clerk to count the money again with you.',
      ['Ou kapav rekont larzan-la avek mwa?', 'Eski ou kapav rekont larzan-la avek mwa?', 'Ou kapav kont larzan-la ankor enn fwa avek mwa?'], 'Use rekont for count again and avek mwa for with me.', 'Can you recount the money with me? Re- adds the idea of doing something again.', 'type'],
  ]),

  ...scene('id', 'Replacing lost ID', 'Mado plays the registration clerk helping you replace a lost identity card.', [
    ['loss', 2, 'report', 'Tell the clerk you have lost your identity card.',
      ['Mo finn perdi mo kart idantite.', 'Mo inn perdi mo kart idantite.', 'Monn perdi mo kart idantite.', 'Bonzour, mo finn perdi mo kart idantite.'], 'Use finn perdi before the name of the card.', 'I’ve lost my identity card. In speech, mo finn can shorten to mo’nn.', 'type'],
    ['last', 3, 'locate', 'You last saw your card on the bus. Listen and answer the clerk.',
      ['Dan bis.', 'Mo ti trouv li dan bis.'], 'Listen for kot and dernie fwa.', 'On the bus. Dan describes being inside a vehicle.',
      'listen', [2, 'Yer tanto.', 'Mo frer.'], 'Kot ou ti trouv ou kart pou dernie fwa?'],
    ['replace', 3, 'request', 'Ask how to get a new card.',
      ['Kouma mo kapav gagn enn nouvo kart?', 'Kouma mo pou gagn enn nouvo kart?', 'Kouma mo kapav gagn enn nouvo kart idantite?'], 'Start with kouma and use gagn for get.', 'How can I get a new card? Nouvo comes before kart.', 'speak'],
    ['form', 3, 'clarify', 'The clerk gives you a form. Ask where to sign.',
      ['Kot mo bizin signe?', 'Kotsa mo bizin signe?', 'Kot mo bizin met mo signatir?', 'Kot mo signe?'], 'Ask kot and use bizin for need to.', 'Where do I need to sign? Kot asks for a location.', 'type'],
    ['notice', 4, 'request', 'Ask the clerk to call when the new card is ready.',
      ['Ou kapav telefonn mwa kan nouvo kart-la pare?', 'Eski ou kapav apel mwa kan nouvo kart-la pare?'], 'Use kan to specify when to call.', 'Can you call me when the new card is ready? Pare means ready.',
      'choice', [1, 'Mo pou telefonn ou avan ki kart-la pare.', 'Ou kapav telefonn mwa kan biro-la ferme?']],
  ]),

  ...scene('data', 'Phone data plans', 'You’re talking to a salesperson about mobile internet for a short stay. You want to keep your number.', [
    ['plan', 2, 'request', 'Ask for an internet plan for one week.',
      ['Mo anvi enn plan internet pou enn semenn.', 'Mo ti pou kontan enn plan internet pou enn semenn.'], 'Look for enn semenn, one week.', 'I want an internet plan for a week. Pou introduces the duration.',
      'choice', [2, 'Mo anvi enn plan internet pou enn mwa.', 'Mo anvi enn plan zis pou apel.']],
    ['use', 3, 'explain', 'You mainly use mobile data to send messages. Listen and answer the salesperson.',
      ['Sirtou pou avoy mesaz.', 'Mo servi li sirtou pou avoy mesaz.'], 'Listen for servi and pou ki zafer.', 'Mainly to send messages. Sirtou highlights the main use.',
      'listen', [1, 'Depi mwa pase.', 'Lor mo telefonn.'], 'Ou servi internet pou ki zafer?'],
    ['volume', 3, 'quantity', 'The salesperson suggests a weekly plan. Ask how many gigabytes it includes. Use giga.',
      ['Ena komie giga dan sa plan-la?', 'Komie giga ena dan sa plan-la?', 'Komie giga mo gagne avek sa plan-la?', 'Ena komie giga?', 'Komie giga?', 'Komie giga mo gagne?'], 'Put komie immediately before giga.', 'How many gigabytes are in this plan? Ena asks what is available.', 'type'],
    ['number', 3, 'clarify', 'Ask if you can keep your number.',
      ['Mo kapav gard mo nimero?', 'Eski mo kapav gard mo nimero?', 'Mo kapav gard mem nimero?'], 'Use gard to mean keep.', 'Can I keep my number? Gard takes the short form before mo nimero.', 'speak'],
    ['renew', 4, 'negotiate', 'The weekly plan can renew automatically. Accept only if it stops after one week.',
      ['Mo pou pran li si li arete apre enn semenn.', 'Si li arete apre enn semenn, mo pou pran li.'], 'Introduce your condition with si.', 'I’ll take it if it stops after a week. Apre marks the end of that period.',
      'choice', [0, 'Mo pou pran li si li kontinie apre enn semenn.', 'Mo pou pran li zis apre enn semenn.']],
  ]),

  ...scene('theft', 'Reporting a stolen bag', 'Rehana plays the police officer taking your report about a bag stolen at a bus stop.', [
    ['theft', 2, 'report', 'Someone grabbed your bag and ran. Report the theft to the officer.',
      ['Enn dimounn finn kokin mo sak.', 'Enn dimounn inn kokin mo sak.', 'Kikenn finn kokin mo sak.', 'Kikenn inn kokin mo sak.', 'Bonzour, enn dimounn finn kokin mo sak.', 'Bonzour, kikenn finn kokin mo sak.'], 'Use kokin with the item taken.', 'Someone has stolen my bag. Enn dimounn leaves the person unidentified.', 'type'],
    ['place', 2, 'locate', 'Listen and answer the officer’s question about the theft.',
      ['Kot bistop.', 'Sa finn arive kot bistop.', 'Kot are bis.', 'Sa finn arive kot are bis.'], 'Listen for the word asking where.', 'At the bus stop. Kot before a landmark means at or by.',
      'listen', [0, 'Ver midi.', 'Enn sak nwar.'], 'Kot sa finn arive?'],
    ['appearance', 3, 'describe', 'Identify your bag as black with a red pocket.',
      ['Mo sak nwar avek enn pos rouz.', 'Se enn sak nwar avek enn pos rouz.'], 'Match each colour to the noun just before it.', 'My bag is black with a red pocket. Pos means pocket.',
      'choice', [2, 'Mo sak rouz avek enn pos nwar.', 'Mo sak nwar avek de pos rouz.']],
    ['contents', 3, 'report', 'You put your keys in the bag before leaving home. Tell the officer what was inside.',
      ['Mo bann lakle ti dan sak-la.', 'Mo bann lakle ti ladan.', 'Ti ena mo bann lakle dan sak-la.', 'Mo bann lakle.', 'Ti ena mo bann lakle ladan.'], 'Use bann for several keys and ti for the past.', 'My keys were in the bag. Ti can come directly before a place phrase.', 'speak'],
    ['witness', 4, 'clarify', 'The officer asks if you saw the thief. Explain that you saw the person but did not see their face.',
      ['Mo ti trouv dimounn-la me mo pa ti trouv so figir.', 'Mo finn trouv dimounn-la me mo pa finn trouv so figir.', 'Mo ti trouv li me mo pa ti trouv so figir.', 'Mo finn trouv li me mo pa finn trouv so figir.', 'Wi, mo finn trouv li me mo pa finn trouv so figir.', 'Wi, mo ti trouv li me mo pa ti trouv so figir.', 'Wi, me mo pa finn trouv so figir.'], 'Contrast ti trouv with pa ti trouv. Use so figir for their face.', 'I saw the person but didn’t see their face. So refers to one person of any gender.', 'type'],
  ]),

  ...scene('guesthouse', 'Checking into a guesthouse', 'Jade plays the host. You and your friend Devi have a two-night booking in Devi’s name.', [
    ['booking', 2, 'identify', 'Speak for both of you. Tell the host you have a reservation under the name Devi.',
      ['Nou ena enn rezervasion lor nom Devi.', 'Lor nom Devi nou ena enn rezervasion.'], 'Use lor nom for under the name.', 'We have a booking under the name Devi. Lor nom links the booking to a guest.',
      'choice', [1, 'Mo anvi anil rezervasion Devi.', 'Mo pe rod enn lasam pou Devi.']],
    ['stay', 2, 'quantity', 'Listen and answer the host’s question about your stay.',
      ['De nwit.', 'Nou pou res de nwit.', '2 nwit.'], 'Listen for the unit that follows komie.', 'Two nights. Nwit gives the unit of the stay.',
      'listen', [2, 'De dimounn.', 'De lasam.'], 'Zot pou res komie nwit?'],
    ['beds', 3, 'request', 'Ask for two separate beds, please.',
      ['De lili separe, silvouple.', 'Nou ti pou kontan de lili separe, silvouple.', '2 lili separe, silvouple.', 'Nou ti pou kontan 2 lili separe, silvouple.', 'Nou kapav gagn de lili separe, silvouple?', 'Nou kapav gagn 2 lili separe, silvouple?'], 'Use lili for bed and separe for separate.', 'Two separate beds, please. Separe follows the noun it describes.', 'type'],
    ['key', 3, 'request', 'The host hands you one key. Speak for both guests and ask for a second key.',
      ['Nou kapav gagn enn deziem lakle?', 'Eski nou kapav gagn enn deziem lakle?', 'Nou kapav gagn enn lot lakle?'], 'Use nou for both guests and enn deziem for a second one.', 'Can we have a second key? Nou includes your travel companion.', 'speak'],
    ['departure', 3, 'schedule', 'Ask what time you both have to leave the room.',
      ['Ki ler nou bizin kit lasam-la?', 'Ki ler nou bizin sorti dan lasam-la?', 'Ki ler nou bizin liber lasam-la?'], 'Use ki ler, nou bizin and kit.', 'What time must we leave the room? Kit takes the place directly after it.', 'type'],
  ]),

  ...scene('flight', 'Reserving a flight', 'Max plays the travel agent helping you plan a return trip to Rodrigues.', [
    ['seat', 2, 'request', 'The agent welcomes you. Ask to book a flight and name your destination.',
      ['Mo anvi rezerv enn vol pou Rodrig.', 'Mo ti pou kontan rezerv enn vol pou Rodrig.', 'Mo anvi rezerv enn vol pou al Rodrig.', 'Mo kapav rezerv enn vol pou Rodrig?', 'Bonzour, mo anvi rezerv enn vol pou Rodrig.', 'Bonzour, mo ti pou kontan rezerv enn vol pou Rodrig.'], 'Use rezerv enn vol and name the destination.', 'I want to book a flight to Rodrigues. Pou introduces the destination.', 'type'],
    ['ticket', 3, 'choose', 'You need to come back too. Listen and choose the right reply.',
      ['Ale-retour, silvouple.', 'Enn biye ale-retour, silvouple.'], 'Listen for the option that includes retour.', 'A return, please. Ale-retour covers both legs of the journey.',
      'listen', [1, 'Zis ale, silvouple.', 'Zis retour, silvouple.'], 'Ou anvi enn biye zis ale ouswa ale-retour?'],
    ['dates', 3, 'schedule', 'You’ve planned a long weekend, Friday to Monday. Give the agent both travel days.',
      ['Mo anvi al vandredi ek retourn lindi.', 'Mo anvi al vandredi ek mo anvi retourn lindi.', 'Vandredi ek lindi.', 'Al vandredi ek retourn lindi.', 'Mo pou al vandredi ek retourn lindi.'], 'Use vandredi for Friday and lindi for Monday.', 'I want to go on Friday and return on Monday. Ek links the two plans.', 'speak'],
    ['time', 4, 'compare', 'There are two Friday flights. Ask which one arrives earlier.',
      ['Lekel parmi sa de vol-la ariv pli boner?', 'Ki vol ki ariv pli boner?'], 'Use ariv for arrive and pli boner for earlier.', 'Which of the two flights arrives earlier? Parmi selects from a group.',
      'choice', [0, 'Lekel parmi sa de vol-la ariv pli tar?', 'Lekel parmi sa de vol-la kout mwins ser?']],
    ['hold', 4, 'negotiate', 'You’ve picked a flight but need time to pay. Ask the agent to keep a seat for you until tomorrow.',
      ['Ou kapav gard enn plas pou mwa ziska demin?', 'Eski ou kapav gard enn plas pou mwa ziska demin?', 'Gard enn plas pou mwa ziska demin, silvouple.'], 'Use gard enn plas and set a limit with ziska.', 'Can you hold a seat for me until tomorrow? Pou mwa identifies the passenger.', 'type'],
  ]),

  ...scene('luggage', 'Retrieving delayed luggage', 'Lila plays the airport baggage agent. Your suitcase is missing and the next flight is due tonight.', [
    ['missing', 2, 'report', 'The baggage belt has stopped. Report your missing suitcase at the desk.',
      ['Mo valiz pankor arive.', 'Mo valiz pa ankor arive.', 'Bonzour, mo valiz pankor arive.', 'Bonzour, mo valiz pa ankor arive.', 'Exkiz mwa, mo valiz pankor arive.'], 'Use pankor for not yet.', 'My suitcase hasn’t arrived yet. Pankor leaves open the possibility of later arrival.', 'type'],
    ['tag', 2, 'offer', 'You kept the baggage stub from check-in. Listen and hand the agent the requested item.',
      ['Ala tiket pou mo valiz.', 'Ala tiket mo valiz.'], 'Listen for tiket and the item it belongs to.', 'Here is the baggage-tag receipt for my suitcase. Ala presents something to the other person.',
      'listen', [2, 'Ala mo paspor.', 'Ala mo kart lasam.'], 'Mo kapav trouv tiket pou ou valiz?'],
    ['ribbon', 3, 'describe', 'The agent shows you photos of delayed bags. Identify the blue suitcase with a yellow ribbon.',
      ['Se valiz ble avek enn riban zonn la.', 'Mo valiz ble avek enn riban zonn.'], 'Use ble for the suitcase and zonn for the ribbon.', 'It’s the blue suitcase with a yellow ribbon. Avek introduces a distinguishing feature.',
      'choice', [1, 'Se valiz zonn avek enn riban ble la.', 'Se valiz ble avek enn riban rouz la.']],
    ['deliver', 3, 'request', 'Ask whether the baggage team can deliver your suitcase to your hotel when it arrives.',
      ['Zot kapav amenn li mo lotel?', 'Eski zot kapav amenn li mo lotel?', 'Zot kapav amenn valiz-la mo lotel?', 'Eski zot kapav amenn valiz-la mo lotel?', 'Zot kapav amenn mo valiz mo lotel?'], 'Use zot for the team and li for the suitcase.', 'Can you bring it to my hotel? Li stands in for the suitcase.', 'speak'],
    ['backup', 4, 'negotiate', 'Offer to collect it tomorrow if it arrives too late tonight.',
      ['Si li ariv tro tar aswar, mo kapav vinn pran li demin.', 'Mo kapav vinn pran li demin si li ariv tro tar aswar.'], 'Look for tro tar aswar and vinn pran li demin.', 'If it arrives too late tonight, I can collect it tomorrow. Vinn pran means come and get.',
      'choice', [0, 'Si li ariv demin, mo kapav vinn pran li tanto.', 'Si li ariv tro tar aswar, zot kapav amenn li demin.']],
  ]),

  ...scene('hair', 'Getting a haircut', 'At Jess’s salon, you want a small trim on the sides and the same length on top.', [
    ['walkin', 2, 'request', 'Ask whether the stylist can cut your hair today.',
      ['Ou kapav koup mo seve zordi?', 'Eski ou kapav koup mo seve zordi?', 'Zordi ou kapav koup mo seve?', 'Bonzour, ou kapav koup mo seve zordi?', 'Bonzour, eski ou kapav koup mo seve zordi?'], 'Use koup mo seve and add zordi.', 'Can you cut my hair today? Koup comes directly before what is cut.', 'type'],
    ['length', 2, 'quantity', 'Listen and answer the stylist. You want a small trim.',
      ['Zis enn santimet.', 'Enn santimet selman.', 'Zis 1 santimet.'], 'Listen for komie and choose a small amount.', 'Just one centimetre. Zis limits the amount to take off.',
      'listen', [1, 'Omwin dis santimet.', 'Lamwatie mo seve.'], 'Komie ou anvi mo koupe?'],
    ['sides', 3, 'describe', 'Ask for the sides to be a little shorter.',
      ['Enn tigit pli kourt lor kote, silvouple.', 'Enn tipe pli kourt lor kote, silvouple.', 'Enn tigit pli kourt lor kote.'], 'Use enn tigit to soften pli kourt.', 'A little shorter on the sides, please. Pli kourt compares lengths.', 'speak'],
    ['top', 3, 'refuse', 'The stylist offers to trim the top too. Ask them to leave it as it is.',
      ['Non, les lao kouma li ete.', 'Les lao kouma li ete, silvouple.'], 'Use les for leave and kouma li ete for as it is.', 'No, leave the top as it is. Lao refers to the top here.',
      'choice', [2, 'Wi, koup lao osi.', 'Non, koup zis lao.']],
    ['mirror', 3, 'request', 'Jess finishes the trim. Ask to see the back in the mirror.',
      ['Mo kapav get deryer dan laglas?', 'Eski mo kapav get deryer dan laglas?', 'Mo kapav trouv deryer dan laglas?'], 'Use deryer for the back and laglas for mirror.', 'Can I see the back in the mirror? Dan places the view in the mirror.', 'type'],
  ]),

  ...scene('repair', 'Repairing a broken phone', 'You take a phone with a broken screen to a repair shop.', [
    ['screen', 2, 'describe', 'The technician greets you and examines your phone. Say the screen is broken.',
      ['Lekran mo telefonn kase.', 'Lekran mo telefonn finn kase.', 'Lekran mo telefonn inn kase.', 'Lekran-la kase.', 'Lekran-la finn kase.', 'Bonzour, lekran mo telefonn kase.'], 'Name the screen first, then the phone it belongs to.', 'My phone screen is broken. Lekran mo telefonn links the part to the device.', 'type'],
    ['cause', 3, 'report', 'The phone slipped out of your hand. Listen and answer the technician.',
      ['Li finn sap dan mo lame.', 'Li inn sap dan mo lame.'], 'Listen for kouma, which asks how.', 'It slipped out of my hand. Sap describes something slipping free.',
      'listen', [0, 'Yer gramatin.', 'Depi de-z-an.'], 'Kouma lekran-la finn kase?'],
    ['estimate', 3, 'price', 'Ask how much replacing the screen will cost.',
      ['Komie sa pou koute pou sanz lekran-la?', 'Komie pou sanz lekran-la?', 'Komie li pou koute pou sanz lekran-la?'], 'Use komie, then pou koute and pou sanz.', 'How much will it cost to replace the screen? The first pou marks the future; the second states the purpose.', 'speak'],
    ['approval', 4, 'negotiate', 'Ask the technician to call before changing any other part.',
      ['Telefonn mwa avan ou sanz enn lot pies, silvouple.', 'Silvouple, apel mwa avan ou sanz enn lot pies.'], 'Use avan for before and enn lot pies for another part.', 'Please call me before you replace another part. Avan introduces the action that must wait.',
      'choice', [1, 'Telefonn mwa apre ki ou finn sanz enn lot pies.', 'Sanz enn lot pies avan ou telefonn mwa.']],
    ['collect', 3, 'schedule', 'Ask when you can come and collect your phone.',
      ['Kan mo kapav vinn pran mo telefonn?', 'Kan mo pou kapav vinn pran mo telefonn?', 'Ki ler mo kapav vinn pran mo telefonn?', 'Kan mo kapav vinn pran li?', 'Ki ler mo kapav vinn pran li?'], 'Use vinn pran after kapav to ask about collecting it.', 'When can I collect my phone? Kan asks when without specifying a day or hour.', 'type'],
  ]),

  ...scene('return', 'Returning damaged goods', 'Reshma plays the shop assistant. You’re returning a cracked cup and have your receipt.', [
    ['return', 2, 'request', 'Tell the shop assistant you want to return this cup.',
      ['Mo anvi retourn sa tas-la.', 'Mo ti pou kontan retourn sa tas-la.'], 'Point out the item with sa … -la.', 'I want to return this cup. Retourn with an object means give it back.',
      'choice', [0, 'Mo anvi aste sa tas-la.', 'Mo anvi gard sa tas-la.']],
    ['date', 2, 'report', 'You bought the cup yesterday. Listen and answer the shop assistant.',
      ['Mo ti aste li yer.', 'Yer.', 'Yer mo ti aste li.'], 'Listen for kan in the question.', 'I bought it yesterday. Ti places the purchase in the past.',
      'listen', [2, 'Dan sa magazin-la.', 'Pou mo ser.'], 'Kan ou ti aste sa tas-la?'],
    ['damage', 3, 'explain', 'Explain that the cup was already cracked when you opened the box.',
      ['Tas-la ti deza fele kan mo ti ouver bwat-la.', 'Kan mo ti ouver bwat-la, tas-la ti deza fele.', 'Tas-la ti deza fele kan mo finn ouver bwat-la.'], 'Use ti deza fele for was already cracked.', 'The cup was already cracked when I opened the box. Deza places the damage before that moment.', 'speak'],
    ['receipt', 2, 'offer', 'The assistant needs proof of purchase. Present your receipt.',
      ['Ala mo resi.', 'Ala mo resi, silvouple.', 'Ala resi-la.', 'Ala li.'], 'Use ala as you hand something over.', 'Here is my receipt. Mo identifies whose receipt it is.', 'type'],
    ['refund', 4, 'negotiate', 'Ask for your money back if no other cup is available.',
      ['Si pena enn lot tas, mo kapav regagn mo larzan?', 'Mo kapav regagn mo larzan si pena enn lot tas?', 'Si pena enn lot tas, eski mo kapav regagn mo larzan?'], 'Start with si pena and use regagn for get back.', 'If there isn’t another cup, can I get my money back? Si makes the request conditional.', 'type'],
  ]),
]
