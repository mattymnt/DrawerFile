import { describe, expect, test } from 'vitest'
import { initialBox, move, resize, setSize, toPixels } from './crop'

describe('cropping', () => {
  test('without a format it is the whole image; 1:1 on 300×100 is the centered square', () => {
    expect(initialBox(300, 100, 'free')).toEqual({ x: 0, y: 0, w: 1, h: 1 })
    expect(toPixels(initialBox(300, 100, '1:1'), 300, 100)).toEqual({ x: 100, y: 0, width: 100, height: 100 })
  })
  test('moving stops at the edges', () => {
    expect(move({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 1, -1)).toEqual({ x: 0.5, y: 0, w: 0.5, h: 0.5 })
  })
  test('a corner keeps the opposite one fixed and stays inside', () => {
    expect(resize({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, 'nw', -1, -1, null)).toEqual({ x: 0, y: 0, w: 0.75, h: 0.75 })
  })
  test('with a format the ratio is kept', () => {
    const box = resize({ x: 0, y: 0, w: 0.25, h: 0.5 }, 'se', 1, 0, 0.5)
    expect(box).toEqual({ x: 0, y: 0, w: 0.5, h: 1 })
  })
  test('widening from the slider moves the box if needed', () => {
    expect(setSize({ x: 0.6, y: 0, w: 0.4, h: 1 }, 'w', 0.8, null)).toEqual({ x: expect.closeTo(0.2), y: 0, w: 0.8, h: 1 })
    expect(setSize({ x: 0, y: 0, w: 0.5, h: 1 }, 'w', 1, 0.5)).toEqual({ x: 0, y: 0, w: 0.5, h: 1 })
  })
  test('at least one pixel', () => {
    expect(toPixels({ x: 1, y: 1, w: 0, h: 0 }, 10, 10)).toEqual({ x: 9, y: 9, width: 1, height: 1 })
  })
})
