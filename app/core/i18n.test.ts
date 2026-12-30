import { expect, test } from 'vitest'
import { messages, pickLang, t } from './i18n'

test('sceglie la lingua del browser, con inglese come riserva', () => {
  expect(pickLang(['it-IT', 'en'])).toBe('it')
  expect(pickLang(['fr', 'it'])).toBe('it')
  expect(pickLang(['fr'])).toBe('en')
  expect(pickLang([])).toBe('en')
})

test('le due lingue hanno le stesse chiavi e nessun testo vuoto', () => {
  expect(Object.keys(messages.it).sort()).toEqual(Object.keys(messages.en).sort())
  for (const lang of ['it', 'en'] as const) for (const v of Object.values(messages[lang])) expect(v.trim()).not.toBe('')
  expect(t('it', 'tagline')).not.toBe(t('en', 'tagline'))
})
