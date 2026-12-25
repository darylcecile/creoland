import type { StoryTurn } from '../types'

function greet(id: string, text: string, prompt: string, explanation: string): StoryTurn {
  return {
    text,
    lesson: {
      id: `greet-${id}`, mode: 'type', prompt,
      answers: ['Bonzour!', 'Bonzur!', 'Bonzoor!', 'Alo!', 'Allo!'],
      hint: 'Try Bonzour! or Alo!',
      explanation,
    },
  }
}

function feelingWell(id: string, text: string, prompt: string, explanation: string): StoryTurn {
  return {
    text,
    lesson: {
      id: `hello-${id}`, mode: 'type', prompt,
      answers: [
        'Mo bien, mersi.', 'Korek, mersi.', 'Mo korek, mersi.', 'Bien, mersi.',
        'Mo bien.', 'Korek.', 'Mo korek.', 'Bien.', 'Mo bien, mersi boukou.',
        'Tou korek!', 'Tou korek, mersi!',
        'Bonzour! Mo bien, mersi.', 'Alo! Mo bien, mersi.', 'Bonzour! Korek, mersi.', 'Alo! Korek, mersi.',
      ],
      hint: 'Try Mo bien, mersi or Korek, mersi.',
      explanation,
    },
  }
}

function introduce(id: string, text: string, prompt: string, explanation: string): StoryTurn {
  return {
    text,
    lesson: {
      id: `introduce-${id}`, mode: 'type', prompt, answers: ['Mo apel'],
      hint: 'Start with Mo apel and add your name.', explanation,
    },
  }
}

export const storyOpenings: Partial<Record<string, readonly StoryTurn[]>> = {
  'radio-thanks': [
    {
      text: '“Enn plezir, {name}!” Lina opens a notebook with seven tabs. “Pou mo lemision radio, mo bizin enn son par distrik. Ou anvi ed mwa?”',
      lesson: {
        id: 'lina-help', mode: 'type', prompt: 'Say yes to helping Lina with her radio show.',
        answers: [
          'Wi!', 'Wi, Lina!', 'Wi, mo anvi!', 'Mo anvi ed ou.', 'Wi, mo anvi ed ou.', 'Wi, mo kapav.',
          'Mo kapav ed ou.', 'Wi, mo kapav ed ou.', 'Wi, mo pou ed ou.', 'Mo pou ed ou.',
          'Dakor!', 'Wi, dakor!', 'Mo dakor.', 'Pena problem!', 'Avek plezir!', 'Wi, avek plezir!',
        ],
        hint: 'Wi means yes.', explanation: '“Mersi!” Lina writes your name on the cover.',
      },
    },
  ],
  'radio-host': [
    greet('mira', 'Mira waves from behind a pile of coconuts.',
      'Say hello to Mira.', '“Bonzour! Mo apel Mira.”'),
    introduce('mira', '“Ek ou, kouma ou apele?”',
      'Tell Mira your name in a sentence.', '“Enn plezir, {name}!”'),
  ],
  'radio-invite': [
    greet('jo', 'Jo puts down his hammer and waves back at Mira.',
      'Call out a greeting to Jo.', '“Alo! Mo apel Jo.”'),
  ],
  'radio-order': [
    greet('dev', 'At the stall, Dev flips a dholl puri. The griddle sizzles.',
      'Greet Dev.', '“Bonzour! Mo apel Dev.” He spots Lina’s recorder.'),
    {
      text: '“A! Pou lemision Lina sa!” The recorder is off. Red button: “Anrezistre”',
      lesson: {
        id: 'dev-permission', mode: 'type', prompt: 'Ask Dev if you can record the sound.',
        answers: [
          'Mo kapav anrezistre?', 'Eski mo kapav anrezistre?', 'Mo kapav anrezistre, silvouple?',
          'Mo kapav?', 'Eski mo kapav?', 'Mo kapav, silvouple?',
          'Mo kapav anrezistre sa?', 'Eski mo kapav anrezistre sa?', 'Mo kapav anrezistre sa son-la?',
          'Ou dakor si mo anrezistre?', 'Eski ou dakor si mo anrezistre?',
        ],
        hint: 'Start with Mo kapav and add the word on the red button.',
        explanation: '“Wi, ou kapav!” Dev clears a spot for the recorder.',
      },
    },
    {
      text: 'Another order comes in. “Mo pa kapav kit mo tawa. Ou kapav donn mwa enn koudme?”',
      lesson: {
        id: 'dev-help', mode: 'type', prompt: 'Offer to help Dev with lunch.',
        answers: [
          'Wi, mo kapav!', 'Wi!', 'Wi, Dev!', 'Mo kapav.', 'Mo kapav ed ou.', 'Wi, mo kapav ed ou.',
          'Mo pou ed ou.', 'Wi, mo pou ed ou.', 'Mo kapav donn ou enn koudme.', 'Wi, mo kapav donn ou enn koudme.',
          'Dakor!', 'Wi, dakor!', 'Pena problem!', 'Avek plezir!', 'Wi, avek plezir!',
        ],
        hint: 'Try Wi, mo kapav! to say yes, I can.', explanation: '“Mersi! Sam ek Nita pe atann zot dezene.”',
      },
    },
  ],
  'radio-bananas': [
    feelingWell('pia', 'Pia sets a bunch of bananas on the scales. “Bonzour! Ki manier?”',
      'Tell Pia you’re fine.', 'Pia smiles. “Bann banann-la bien dou!”'),
  ],
  'radio-mild': [
    introduce('sam', 'Sam makes room on the bench. “Alo! Mo apel Sam. Kouma ou apele?”',
      'Tell Sam your name in a sentence.', '“Enn plezir, {name}!”'),
  ],
  'radio-where': [
    greet('sara', 'The next morning, Sara is by the creek with two fish baskets.',
      'Greet Sara.', '“Bonzour! Mo apel Sara.” She spots the recorder. “Dev finn telefonn mwa.”'),
  ],
  'radio-market': [
    greet('yann', 'Yann looks up from a sketch of the river.',
      'Say hello to Yann.', '“Alo!” Yann spots Sara stranded with her baskets. “Ena enn lot semin.” He unfolds a map.'),
  ],
  'radio-borrow': [
    feelingWell('ravi', 'At the workshop, Ravi stops a spinning wheel. “Alo! Ki manier?”',
      'Tell Ravi you’re fine after the climb.', 'Ravi offers you a glass of water. “Asiz isi!”'),
  ],
  'radio-sequence': [
    greet('elsa', 'Elsa lowers her microphone as a bird flies off.',
      'Say a quiet hello to Elsa.', '“Alo!” Elsa spots the bell. “Ravi finn avoy mwa enn mesaz.”'),
  ],
  'radio-today': [
    greet('asha', 'The next morning, Asha sets out cups in the garden.',
      'Wish Asha a good morning.', '“Bonzour! Elsa finn koz ar mwa pou lemision. Ou kapav anrezistre kan mo vers dite onz-er.”'),
  ],
  'radio-forecast': [
    {
      text: 'A gust flips Asha’s umbrella inside out. Bo looks up. “Bonzour! Ou korek?”',
      lesson: {
        id: 'hello-bo', mode: 'type', prompt: 'Reassure Bo that you’re all right.',
        answers: ['Korek, mersi.', 'Korek.', 'Mo korek.', 'Mo korek, mersi.', 'Mo bien.', 'Mo bien, mersi.',
          'Wi!', 'Wi, mersi.', 'Wi, korek.', 'Wi, korek, mersi.', 'Wi, mo korek.', 'Wi, mo korek, mersi.', 'Wi, mo bien.', 'Wi, mo bien, mersi.'],
        hint: 'Try Korek, mersi or Mo bien, mersi.',
        explanation: '“Ayo, sa lapli-la!” Bo straightens the umbrella.',
      },
    },
  ],
  'radio-venue': [
    introduce('rina', 'Rina opens the booking register. “Bonzour! Ki ou nom?”',
      'Give Rina your name in a sentence.', '“Mersi, {name}!” Rina writes your name in the eleven o’clock slot.'),
  ],
  'radio-departure': [
    greet('noor', 'The next morning, Noor blows a whistle at the station. Two sharp notes.',
      'Greet Noor at the bus door.', '“Bonzour! Mo apel Noor.”'),
  ],
  'radio-second': [
    introduce('may', '“Alo! Mo apel May. Kouma ou apele?”',
      'Introduce yourself to May by name.', '“Enn plezir, {name}!” May squints at the board. “Mo finn bliye mo linet!”'),
  ],
  'radio-relay': [
    greet('jay', 'The red light goes out. Jay slides the booth window open.',
      'Say hello to Jay.', '“Alo, alo!” Jay puts down his headphones.'),
  ],
  'radio-instrument': [
    introduce('leela', 'At the harbour studio, Leela holds up a blank name card. “Bonzour! Kouma ou apele?”',
      'Tell Leela your name in a sentence.', '“Bienveni, {name}!” Leela sets your card by the mic. “Se ou ki pou ferm lemision.”'),
  ],
  'radio-demo': [
    feelingWell('tiom', 'Leela taps the railing. Tiom taps back. Tiom: “Alo! Ki manier?”',
      'Tell Tiom you’re well.', 'Tiom pulls up two chairs. Tiom: “Vinn asize!”'),
  ],
  'radio-yesterday': [
    greet('ana', 'In the hall, Ana sets down a coil of cables and offers her hand.',
      'Greet Ana.', '“Bonzour! Tiom finn telefonn mwa.”'),
  ],
}
