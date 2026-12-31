import { expect, test } from 'vitest'
import { messages, pickLang, t } from './i18n'

test('picks the browser language, with English as fallback', () => {
  expect(pickLang(['it-IT', 'en'])).toBe('it')
  expect(pickLang(['fr', 'it'])).toBe('it')
  expect(pickLang(['fr'])).toBe('en')
  expect(pickLang([])).toBe('en')
})

test('both languages have the same keys and no empty text', () => {
  expect(Object.keys(messages.it).sort()).toEqual(Object.keys(messages.en).sort())
  for (const lang of ['it', 'en'] as const) for (const v of Object.values(messages[lang])) expect(v.trim()).not.toBe('')
  expect(t('it', 'tagline')).not.toBe(t('en', 'tagline'))
})
