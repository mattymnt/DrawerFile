import { expect, test } from 'vitest'
import { bitrateFor, MIN_VIDEO_BITRATE } from './bitrate'

test('10 MB for 60 s with 128 kbps audio and a 5% margin', () => {
  expect(bitrateFor(10_000_000, 60, 128_000)).toBe(1_138_666)
})

test('unreachable target', () => {
  expect(bitrateFor(1_000_000, 600, 128_000)).toBeLessThan(MIN_VIDEO_BITRATE)
})
