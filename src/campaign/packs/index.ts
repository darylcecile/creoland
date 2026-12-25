import type { Practice } from '../../game/types'
import { beginner } from './beginner'
import { home } from './home'
import { intermediate } from './intermediate'
import { services } from './services'
import { advanced } from './advanced'
import { society } from './society'
import { culture } from './culture'
import { nature } from './nature'

export const practice: readonly Practice[] = [
  ...beginner,
  ...home,
  ...intermediate,
  ...services,
  ...advanced,
  ...society,
  ...culture,
  ...nature,
]
