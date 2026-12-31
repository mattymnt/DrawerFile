import { expect, test } from 'vitest'
import { bitrateFor, MIN_VIDEO_BITRATE } from './bitrate'

test('10 MB per 60 s con audio a 128 kbps e margine del 5%', () => {
  expect(bitrateFor(10_000_000, 60, 128_000)).toBe(1_138_666)
})

test('obiettivo irrealizzabile', () => {
  expect(bitrateFor(1_000_000, 600, 128_000)).toBeLessThan(MIN_VIDEO_BITRATE)
})
