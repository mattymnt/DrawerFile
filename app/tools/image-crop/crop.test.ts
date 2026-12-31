import { describe, expect, test } from 'vitest'
import { initialBox, move, resize, setSize, toPixels } from './crop'

describe('ritaglio', () => {
  test('senza formato è tutta l’immagine; 1:1 su 300×100 è il quadrato al centro', () => {
    expect(initialBox(300, 100, 'free')).toEqual({ x: 0, y: 0, w: 1, h: 1 })
    expect(toPixels(initialBox(300, 100, '1:1'), 300, 100)).toEqual({ x: 100, y: 0, width: 100, height: 100 })
  })
  test('spostare si ferma ai bordi', () => {
    expect(move({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 1, -1)).toEqual({ x: 0.5, y: 0, w: 0.5, h: 0.5 })
  })
  test('un angolo tiene fermo quello opposto e non esce', () => {
    expect(resize({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, 'nw', -1, -1, null)).toEqual({ x: 0, y: 0, w: 0.75, h: 0.75 })
  })
  test('con un formato il rapporto resta', () => {
    const box = resize({ x: 0, y: 0, w: 0.25, h: 0.5 }, 'se', 1, 0, 0.5)
    expect(box).toEqual({ x: 0, y: 0, w: 0.5, h: 1 })
  })
  test('allargare dal cursore sposta il riquadro se serve', () => {
    expect(setSize({ x: 0.6, y: 0, w: 0.4, h: 1 }, 'w', 0.8, null)).toEqual({ x: expect.closeTo(0.2), y: 0, w: 0.8, h: 1 })
    expect(setSize({ x: 0, y: 0, w: 0.5, h: 1 }, 'w', 1, 0.5)).toEqual({ x: 0, y: 0, w: 0.5, h: 1 })
  })
  test('almeno un pixel', () => {
    expect(toPixels({ x: 1, y: 1, w: 0, h: 0 }, 10, 10)).toEqual({ x: 9, y: 9, width: 1, height: 1 })
  })
})
