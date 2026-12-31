import { describe, expect, test } from 'vitest'
import { parsePages } from './pages'

describe('intervalli di pagine', () => {
  test('vuoto = tutte; intervalli e pagine singole, senza doppioni e in ordine', () => {
    expect(parsePages(' ', 3)).toEqual([1, 2, 3])
    expect(parsePages('5, 1-3; 2', 5)).toEqual([1, 2, 3, 5])
  })
  test.each(['0', '4', '2-1', '1-9', 'a', '1-', '-2'])('"%s" è un errore', (text) => {
    expect(() => parsePages(text, 3)).toThrow('pages')
  })
})
