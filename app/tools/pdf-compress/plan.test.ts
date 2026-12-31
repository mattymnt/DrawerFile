import { expect, test } from 'vitest'
import { target } from './plan'

const shown = { width: 375, height: 250 } // points

test('a large photo is shrunk to the resolution it is shown at', () => {
  expect(target({ width: 3000, height: 2000 }, shown, 150)).toEqual({ width: 781, height: 521 })
})

test('an image is never enlarged', () => {
  expect(target({ width: 700, height: 500 }, shown, 150)).toEqual({ width: 700, height: 500 })
})

test('tiny images are left alone', () => {
  expect(target({ width: 31, height: 400 }, shown, 150)).toBeNull()
})

test('a stretched image keeps enough pixels on both sides', () => {
  expect(target({ width: 1000, height: 1000 }, { width: 72, height: 144 }, 100)).toEqual({ width: 200, height: 200 })
})
