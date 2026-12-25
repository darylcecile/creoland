import { beginner, beginnerTranslations } from './beginner'
import { home, homeTranslations } from './home'
import { intermediate, intermediateTranslations } from './intermediate'
import { services, servicesTranslations } from './services'
import { advanced, advancedTranslations } from './advanced'
import { society, societyTranslations } from './society'
import { culture, cultureTranslations } from './culture'
import { nature, natureTranslations } from './nature'

export const residentResponses: Readonly<Record<string, string>> = {
  ...beginner, ...home, ...intermediate, ...services, ...advanced, ...society, ...culture, ...nature,
}

export const residentTranslations: Readonly<Record<string, string>> = {
  ...beginnerTranslations,
  ...homeTranslations,
  ...intermediateTranslations,
  ...servicesTranslations,
  ...advancedTranslations,
  ...societyTranslations,
  ...cultureTranslations,
  ...natureTranslations,
}
