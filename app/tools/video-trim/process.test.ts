import { expect, test } from 'vitest'
import { clampTrim } from './trim'

test('la fine non può venire prima dell’inizio', () => {
  expect(clampTrim({ start: 3, end: 5 }, 'end', 1, 10).end).toBeCloseTo(3.1)
  expect(clampTrim({ start: 3, end: 5 }, 'start', 9, 10).start).toBeCloseTo(4.9)
  expect(clampTrim({ start: 3, end: 5 }, 'end', 99, 10).end).toBe(10)
})
