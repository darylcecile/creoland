import type { Content } from '../types'
import { broadcast } from './broadcast'
import { discoveries, districts, items, npcs } from './island'
import { errands } from './neighbours'

export const content: Content = {
  districts, npcs, discoveries, items,
  quests: [...broadcast, ...errands],
}
