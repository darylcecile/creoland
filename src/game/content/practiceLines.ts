// Omitted fields keep the original scene or task. The speaker is the voice in
// the scene, which can differ from the resident helping with the exercise.
export const practiceLines: Record<string, { line: string; context?: string; prompt?: string; speaker?: string }> = {
  'beginner-follow-up': {
    speaker: 'Vina', line: 'Mo finn gagn enn nouvo travay.',
    prompt: 'Ask where your neighbour works now.',
  },
  'beginner-elder-mother': {
    speaker: 'Mrs Lou', line: 'Kouma ou mama ete?',
    prompt: 'Tell Mrs Lou your mother is well and thank her for asking.',
  },
  'beginner-pen-duration': {
    speaker: 'Jo', line: 'Pou komie letan?',
    prompt: 'The note will take a minute. Reassure your neighbour it won’t take longer.',
  },
  'beginner-hobby-subject': {
    speaker: 'Sasha', line: 'Ki to desine?',
    prompt: 'Your sketchbook is full of birds. Describe what you often draw.',
  },
  'home-family-brothers': {
    speaker: 'Robert', line: 'To ena komie frer?',
    prompt: 'You have an older brother and a younger one. Give the total.',
  },
  'home-routine-wake': {
    speaker: 'Sam', line: 'Ki ler to leve?',
    prompt: 'You get up when your alarm rings at 6 am. Answer your housemate.',
  },
  'home-shirt-small': {
    speaker: 'Friend', line: 'Kouma li ete?',
    prompt: 'The buttons won’t close. Explain the problem with the size.',
  },
  'home-leak-place': {
    speaker: 'Plumber', line: 'Kot sa?',
    prompt: 'Tell the plumber exactly where the water is collecting.',
  },
  'home-waste-bottle': {
    speaker: 'Flatmate', line: 'Sa boutey-la an plastik?',
    prompt: 'Correct them: it is glass.',
  },
  'home-pack-days': {
    speaker: 'Sister', line: 'Nou pou res komie zour?',
    prompt: 'You’ll be there Saturday and Sunday. Give the length of the stay.',
  },
  'home-birthday-date': {
    speaker: 'Nita', line: 'Kan laniverser Lina?',
    prompt: 'You’ve marked Saturday on the calendar. Give the day.',
  },
  'intermediate-taxi-destination': {
    context: 'A driver offers you a ride. You need a licensed taxi.',
    speaker: 'First driver', line: 'Non, mo pena lisans taxi.',
    prompt: 'You find a licensed taxi-trin at the rank. Ask the new driver where the shared taxi is going.',
  },
  'intermediate-taxi-drop': {
    context: 'You and your friend agree on the fare.',
    speaker: 'Driver', line: 'Kot mo depoz zot?',
  },
  'intermediate-route-bank': {
    context: 'Your friend is already up ahead.',
    speaker: 'Dan', line: 'Pa travers pon-la. Lapos anfas labank.',
  },
  'intermediate-meal-rice': {
    context: 'You’ve ordered fish curry.',
    speaker: 'Tara', line: 'Diri ouswa dipin?',
  },
  'intermediate-bus-delay': {
    context: 'Your friend is worried. Noor checks the timetable.',
    speaker: 'Noor', line: 'Bis-la pou ale dan vin minit.',
  },
  'intermediate-take-home': {
    context: 'You’re picking up lunch for yourself and a friend.',
    speaker: 'Fiza', line: 'Pou manz isi?',
  },
  'intermediate-table-party': {
    context: 'Three adults and one child are coming.',
    speaker: 'Host', line: 'Pou komie dimounn?',
  },
  'intermediate-table-name': {
    context: 'Lina asked you to book dinner for her group.',
    speaker: 'Host', line: 'Lor ki nom?',
  },
  'intermediate-map-north': {
    context: 'North is at the top of your map.',
    speaker: 'Dani', line: 'Pran pon ki dan lenor.',
  },
  'services-symptoms-fever': {
    speaker: 'Amin', line: 'Ou ena lafiev?',
    prompt: 'Your temperature is normal. Answer the nurse.',
  },
  'advanced-repair-4': {
    speaker: 'Jean', line: 'Sa enn rouz-la?',
    prompt: 'Specify the blue gate instead of the red one.',
  },
  'culture-chinatown-lanterns': {
    context: 'A child points at the red lanterns over the street.',
    speaker: 'Child', line: 'Ki kouler?',
  },
  'culture-shivaratree-rest': {
    context: 'A walker reaches your water stop. There are chairs under a tent.',
    speaker: 'Walker', line: 'Kot mo kapav repoze?',
  },
  'culture-proverbs-meaning': {
    context: 'At the spice stall, a child shrugs off a taunt.',
    speaker: 'Rose', line: 'Dilo lor bred sonz',
  },
  'culture-proverbs-image': {
    context: 'Rose uses a taro leaf to explain the proverb.',
    speaker: 'Proverb', line: 'Dilo lor bred sonz',
  },
  'culture-proverbs-apply': {
    context: 'Some children tease a younger child who keeps playing.',
    speaker: 'Rose', line: 'Dilo lor bred sonz',
  },
  'culture-proverbs-second': {
    context: 'Rose shares another saying.',
    speaker: 'Rose', line: 'Tou lannwit ena so gramatin.',
  },
  'culture-proverbs-comfort': {
    context: 'A close friend has failed an exam. You remember Rose’s saying.',
    speaker: 'Proverb', line: 'Tou lannwit ena so gramatin.',
  },
}

export const practiceTranslations: Record<string, string> = {
  'Mo finn gagn enn nouvo travay.': 'I got a new job.',
  'Kouma ou mama ete?': 'How is your mother?',
  'Pou komie letan?': 'For how long?',
  'Ki to desine?': 'What do you draw?',
  'To ena komie frer?': 'How many brothers do you have?',
  'Ki ler to leve?': 'What time do you get up?',
  'Kouma li ete?': 'How is it?',
  'Kot sa?': 'Where exactly?',
  'Sa boutey-la an plastik?': 'Is that bottle made of plastic?',
  'Nou pou res komie zour?': 'How many days will we stay?',
  'Kan laniverser Lina?': 'When is Lina’s birthday?',
  'Non, mo pena lisans taxi.': 'No, I don’t have a taxi licence.',
  'Kot mo depoz zot?': 'Where should I drop you both off?',
  'Pa travers pon-la. Lapos anfas labank.': 'Don’t cross the bridge. The post office is opposite the bank.',
  'Diri ouswa dipin?': 'Rice or bread?',
  'Bis-la pou ale dan vin minit.': 'The bus leaves in twenty minutes.',
  'Pou manz isi?': 'Eating here?',
  'Pou komie dimounn?': 'For how many people?',
  'Lor ki nom?': 'Under what name?',
  'Pran pon ki dan lenor.': 'Take the bridge to the north.',
  'Ou ena lafiev?': 'Do you have a fever?',
  'Sa enn rouz-la?': 'The red one?',
  'Ki kouler?': 'What colour?',
  'Kot mo kapav repoze?': 'Where can I rest?',
  'Dilo lor bred sonz': 'Water on a taro leaf',
  'Tou lannwit ena so gramatin.': 'Every night has its morning.',
}
