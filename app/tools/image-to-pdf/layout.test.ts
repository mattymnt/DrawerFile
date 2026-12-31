import { describe, expect, test } from 'vitest'
import { layout } from './layout'

describe('PDF page', () => {
  test('A4: orientation follows the photo, centered within the margins', () => {
    const tall = layout(1000, 2000, 'a4', 0)
    expect(tall.page).toEqual([595.28, 841.89])
    expect(tall.image.height).toBeCloseTo(841.89)
    expect(tall.image.x).toBeCloseTo((595.28 - 841.89 / 2) / 2)
    const wide = layout(2000, 1000, 'a4', 20)
    expect(wide.page).toEqual([841.89, 595.28])
    expect(wide.image.width).toBeCloseTo(801.89)
    expect(wide.image.x).toBeCloseTo(20)
  })
  test('image size: 96 pixels per inch plus margins', () => {
    expect(layout(400, 200, 'image', 10)).toEqual({ page: [320, 170], image: { x: 10, y: 10, width: 300, height: 150 } })
  })
  test('never beyond the PDF page limit', () => {
    expect(layout(40000, 100, 'image', 0).page[0]).toBe(14400)
  })
})
