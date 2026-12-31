import { describe, expect, test } from 'vitest'
import { parsePages } from './pages'

describe('page ranges', () => {
  test('empty = all; ranges and single pages, no duplicates and in order', () => {
    expect(parsePages(' ', 3)).toEqual([1, 2, 3])
    expect(parsePages('5, 1-3; 2', 5)).toEqual([1, 2, 3, 5])
  })
  test.each(['0', '4', '2-1', '1-9', 'a', '1-', '-2'])('"%s" is an error', (text) => {
    expect(() => parsePages(text, 3)).toThrow('pages')
  })
})
