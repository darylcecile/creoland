import type { Lesson } from '../game/types'

export interface Decision {
  task: string
  clue: string
  hint: string
  update?: string
  options: [best: string, alternative: string, other: string]
  result: string
}

export interface Assignment {
  name: string
  focus: RegExp
  plan: (n: number) => Decision
}

// The first plan satisfies the brief. Hours are fictional timetable entries.
export const roles: Assignment[] = [
  {
    name: 'Scheduler', focus: /time|when|meet|plan|schedule|hour/i, plan: n => ({
      task: 'Book the first briefing everyone can attend.',
      hint: 'Add setup time to arrival, then take the earliest available slot.',
      clue: `The crew arrives at ${n}:40. Allow 15 minutes to set up.`,
      options: [`${n + 1}:00`, `${n}:45`, `${n + 1}:30`], result: 'Briefing booked',
    }),
  },
  {
    name: 'Treasurer', focus: /money|cost|price|pay|cheap|spend|shop|market/i, plan: n => ({
      task: 'Book the cheapest team including travel.',
      hint: 'Add the travel charge to both visiting quotes before comparing prices.',
      clue: 'The local team walks. Add Rs 12 to each visiting team’s fee.',
      options: [`Local Rs ${n + 14}`, `Visitors Rs ${n + 4}`, `Visitors Rs ${n + 9}`], result: 'Fee agreed',
    }),
  },
  {
    name: 'Dispatcher', focus: /how many|count|seat|group|bus|travel|transport/i, plan: n => ({
      task: 'Send the smallest van that fits everyone.',
      hint: 'Count both guides and the driver as well as the guests.',
      clue: `We have ${n} guests, two guides and a driver. Counts include the driver’s seat.`,
      options: [`${n + 3} seats`, `${n + 2} seats`, `${n + 6} seats`], result: 'Van reserved',
    }),
  },
  {
    name: 'Editor', focus: /clarify|consent|permission|confirm|report|record/i, plan: n => ({
      task: 'Pick the latest approved update.',
      hint: 'Discard withdrawn updates first, then compare the times.',
      clue: `The source withdrew everything sent after ${n}:30.`,
      options: [`${n}:25 signed`, `${n}:15 signed`, `${n}:40 signed`], result: 'Update cleared',
    }),
  },
  {
    name: 'Trainer', focus: /work|teach|learn|help|school|team|job/i, plan: n => ({
      task: 'Pair every new helper with one mentor. Use the fewest mentors possible.',
      hint: 'Subtract the independent helpers from the total.',
      clue: `There are ${n + 4} helpers. Four already work independently.`,
      options: [`${n} mentors`, `${n + 4} mentors`, `${n - 1} mentors`], result: 'Mentors assigned',
    }),
  },
  {
    name: 'Surveyor', focus: /way|direction|route|where|place|road|walk/i, plan: n => ({
      task: 'Find the quickest open path to the meeting.',
      hint: 'Compare the road with the bridge after adding the crossing time.',
      clue: 'A fallen branch blocks the lane. Add five minutes to cross the bridge.',
      options: [`Road ${n + 4} min`, `Bridge ${n} min`, `Lane ${n - 2} min`], result: 'Access confirmed',
    }),
  },
  {
    name: 'Interpreter', focus: /speak|phone|language|call|repeat|meaning|explain/i, plan: n => ({
      task: 'Arrange a private bilingual call.',
      hint: 'Check both the privacy setting and the end of the shared time slot.',
      clue: `Both speakers are free from ${n}:15 until ${n}:45. No recording.`,
      options: [`${n}:30 private`, `${n}:20 recorded`, `${n}:50 private`], result: 'Call agreed',
    }),
  },
  {
    name: 'Archivist', focus: /story|past|describe|remember|lost|find|letter|paper/i, plan: n => ({
      task: 'Recover the missing page from the field register.',
      hint: 'Find the number between the two pages in the incomplete file.',
      clue: `The blue file jumps from page ${n} to page ${n + 2}. The green file is complete.`,
      options: [`Blue ${n + 1}`, `Green ${n + 1}`, `Blue ${n + 2}`], result: 'Register repaired',
    }),
  },
]

export const changes: Assignment[] = [
  {
    name: 'Sudden rain', focus: /weather|rain|inside|shelter|storm|change/i, plan: n => ({
      task: 'Move the meeting under cover.', clue: `${n + 3} people are coming. Keep everyone together.`,
      hint: 'Look for a roof and enough space for the whole group.',
      options: [`Hall for ${n + 4}`, `Tent for ${n}`, `Lawn for ${n + 8}`], result: 'Meeting moved',
    }),
  },
  {
    name: 'Missed connection', focus: /bus|ride|travel|ticket|leave|arriv|late/i, plan: n => ({
      task: 'Rebook a direct service in time for the handoff.', clue: `Leave after ${n}:10 and arrive by ${n + 1}:00.`,
      hint: 'Check departure first. Add the journey time to check arrival.',
      options: [`${n}:20 + 35 min`, `${n}:05 + 25 min`, `${n}:30 + 40 min`], result: 'Connection saved',
    }),
  },
  {
    name: 'Funding cut', focus: /price|money|cost|pay|budget|order|buy/i, plan: n => ({
      task: 'Replace the printing order within budget.', clue: `We need ${n} notices. Only Rs ${n * 3} remains.`,
      hint: 'Check the quantity before multiplying it by the unit price.',
      options: [`${n} at Rs 3 each`, `${n - 1} at Rs 2 each`, `${n + 1} at Rs 3 each`], result: 'Notices funded',
    }),
  },
  {
    name: 'Shift swap', focus: /time|wait|late|help|instead|plan|work/i, plan: n => ({
      task: 'Find relief for the entire gap.', clue: `The desk needs cover from ${n}:30 to ${n + 2}:00.`,
      hint: 'The shift must cover both the first and last minutes of the gap.',
      options: [`${n}:00–${n + 2}:00`, `${n}:30–${n + 1}:30`, `${n + 1}:00–${n + 3}:00`], result: 'Relief arranged',
    }),
  },
  {
    name: 'Duplicate entries', focus: /count|correct|number|how many|people|group/i, plan: n => ({
      task: 'Correct the volunteer register.', clue: `List A has ${n} names. List B has six. Two names appear on both.`,
      hint: 'Add the list sizes, then subtract the duplicates once.',
      options: [`${n + 4} people`, `${n + 6} people`, `${n + 2} people`], result: 'Register corrected',
    }),
  },
  {
    name: 'Power cut', focus: /call|repair|phone|work|power|problem|light/i, plan: n => ({
      task: 'Keep the hotline open with the lightest working kit.', clue: `We need ${n} hours of power. Each battery lasts two hours.`,
      hint: 'Divide the hours by two and round up to a whole battery.',
      options: [`${Math.ceil(n / 2)} cells`, `${Math.ceil(n / 2) - 1} cells`, `${n} cells`], result: 'Hotline restored',
    }),
  },
  {
    name: 'Private request', focus: /ask|consent|permission|request|private/i, plan: n => ({
      task: 'Pass the correction to the right team in confidence.', clue: `Team ${n} allows a sealed note only.`,
      hint: 'Match the team number and use a private delivery method.',
      options: [`Team ${n} envelope`, `Team ${n} broadcast`, `Team ${n + 1} envelope`], result: 'Private note delivered',
    }),
  },
  {
    name: 'Quiet hours', focus: /neighbour|time|phone|call|noise|message|quiet/i, plan: n => ({
      task: 'Change the announcement without disturbing neighbours.', clue: `No loudspeakers before ${n + 1}:00. Everyone must hear by ${n}:45.`,
      hint: 'Find a quiet way to reach everyone before the deadline.',
      options: [`${n}:30 phone calls`, `${n}:35 loudspeaker`, `${n + 1}:00 phone calls`], result: 'Neighbours informed',
    }),
  },
  {
    name: 'Two pickup points', focus: /pick up|bus|road|route|transport|travel/i, plan: n => ({
      task: 'Choose one van for both groups.', clue: `There are ${n} passengers here and five at the next stop.`,
      hint: 'Adjust the second group first, then include the extra guide.',
      update: 'Two at the next stop went home. We also need a lift for one extra guide. Each quote excludes the driver.',
      options: [`${n + 4} places`, `${n + 3} places`, `${n + 2} places`], result: 'Groups reunited',
    }),
  },
  {
    name: 'Double booking', focus: /book|room|place|meeting|time|appointment/i, plan: n => ({
      task: 'Find a free room for a 30-minute meeting.', clue: `The hall is in use until ${n}:40. The office is free from ${n}:20.`,
      hint: 'Check that the room is free at the start and the guest can stay until the end.',
      update: `Our guest leaves at ${n + 1}:00.`,
      options: [`Office ${n}:25`, `Hall ${n}:30`, `Hall ${n}:45`], result: 'Room confirmed',
    }),
  },
  {
    name: 'Refund due', focus: /pay|change|cost|price|money|bank/i, plan: n => ({
      task: 'Return the exact balance to the sponsor.', clue: `The sponsor left Rs ${n * 10}. We paid Rs ${n * 4} for supplies.`,
      hint: 'Add the refund to the balance, then subtract the cost of the bags.',
      update: 'We got a Rs 6 refund, then paid Rs 4 for bags.',
      options: [`Rs ${n * 6 + 2}`, `Rs ${n * 6 - 2}`, `Rs ${n * 6 + 6}`], result: 'Balance returned',
    }),
  },
  {
    name: 'Access request', focus: /help|walk|direction|way|access|visit|arriv/i, plan: n => ({
      task: 'Choose a step-free route before closing.', clue: `The side gate and main gate have ramps. The shortcut has stairs.`,
      hint: 'Compare the time left with the walking times to the two ramps.',
      update: `The gates close in ${n} minutes.`,
      options: [`Side gate ${n - 1} min`, `Main gate ${n + 1} min`, `Shortcut ${n - 3} min`], result: 'Ramp route marked',
    }),
  },
  {
    name: 'Staggered breaks', focus: /work|time|lunch|break|help|meet/i, plan: n => ({
      task: 'Find a 15-minute break for the relief worker.', clue: `One colleague is away until ${n}:15, another leaves at ${n}:40.`,
      hint: 'Fit the full break between one return and the next departure.',
      update: 'Only one person can be away at a time.',
      options: [`${n}:20`, `${n}:10`, `${n}:30`], result: 'Break covered',
    }),
  },
  {
    name: 'Revised permission', focus: /record|allow|agree|consent|ask|music/i, plan: n => ({
      task: 'Send only material cleared for public use.', clue: `The speaker allows audio from take ${n} and a photo from take ${n + 1}.`,
      hint: 'Check the take number for the permission that still applies.',
      update: 'They have since withdrawn permission for all photos.',
      options: [`Audio ${n}`, `Photo ${n + 1}`, `Audio ${n + 1}`], result: 'Release updated',
    }),
  },
  {
    name: 'Split consignment', focus: /order|deliver|parcel|send|pack|count|number/i, plan: n => ({
      task: 'Send the remaining packages in equal loads.', clue: `There were ${n * 3 + 2} parcels. The sponsor collected two.`,
      hint: 'Subtract the collected parcels before dividing by three.',
      update: 'Three couriers can take one load each. Leave nothing behind.',
      options: [`${n} each`, `${n + 1} each`, `${n - 1} each`], result: 'Loads balanced',
    }),
  },
  {
    name: 'Wrong edition', focus: /correct|replace|report|message|change|letter|write/i, plan: n => ({
      task: 'Keep the newest verified notice.', clue: `Edition ${n} was approved. Its replacement needs two signatures.`,
      hint: 'Compare the edition numbers of notices with full approval.',
      update: `Edition ${n + 1} has one signature. Edition ${n + 2} has both.`,
      options: [`Edition ${n + 2}`, `Edition ${n}`, `Edition ${n + 1}`], result: 'Old notice replaced',
    }),
  },
]

export function crewChoice(id: string, plan: Decision, order: number, handoff: string): Lesson {
  const [best, ...choices] = plan.options
  choices.splice(order % 3, 0, best)
  return {
    id: `crew-plan-${id}`, mode: 'choice', choices, answers: [best], hint: plan.hint,
    prompt: [plan.clue, plan.update, plan.task].filter(Boolean).join(' '),
    explanation: `${plan.result}: ${best}. ${handoff}`,
  }
}
