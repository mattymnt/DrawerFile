import { describe, expect, test } from 'vitest'
import { layout } from './layout'

describe('pagina del PDF', () => {
  test('A4: l’orientamento segue la foto, che sta nei margini al centro', () => {
    const tall = layout(1000, 2000, 'a4', 0)
    expect(tall.page).toEqual([595.28, 841.89])
    expect(tall.image.height).toBeCloseTo(841.89)
    expect(tall.image.x).toBeCloseTo((595.28 - 841.89 / 2) / 2)
    const wide = layout(2000, 1000, 'a4', 20)
    expect(wide.page).toEqual([841.89, 595.28])
    expect(wide.image.width).toBeCloseTo(801.89)
    expect(wide.image.x).toBeCloseTo(20)
  })
  test('misura dell’immagine: 96 pixel per pollice più i margini', () => {
    expect(layout(400, 200, 'image', 10)).toEqual({ page: [320, 170], image: { x: 10, y: 10, width: 300, height: 150 } })
  })
  test('mai oltre il limite di pagina del PDF', () => {
    expect(layout(40000, 100, 'image', 0).page[0]).toBe(14400)
  })
})
