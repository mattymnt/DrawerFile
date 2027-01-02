import { expect, test } from 'vitest'
import { resize, type Edit } from './edits'
import { simplify } from './strokes'

test('aligned points become two, ends are kept, corners stay', () => {
  const straight = Array.from({ length: 100 }, (_, i): [number, number] => [i, i])
  expect(simplify(straight, 0.5)).toEqual([[0, 0], [99, 99]])
  expect(simplify([[0, 0], [5, 0], [10, 10]], 0.5)).toEqual([[0, 0], [5, 0], [10, 10]])
  expect(simplify([[3, 3]], 0.5)).toEqual([[3, 3]])
  // a closed loop: same first and last point
  expect(simplify([[0, 0], [10, 0], [0, 0]], 0.5)).toEqual([[0, 0], [10, 0], [0, 0]])
})

test('width and height are set on marks and shapes', () => {
  const style = { id: 'a', page: 0, color: '#000000', width: 2 }
  const highlight: Edit = { ...style, kind: 'highlight', rects: [{ x: 10, y: 20, w: 100, h: 10 }] }
  expect(resize(highlight, 50, 30)).toMatchObject({ rects: [{ x: 10, y: 20, w: 50, h: 30 }] })
  const line: Edit = { ...style, kind: 'shape', shape: 'line', from: [50, 50], to: [20, 50] }
  expect(resize(line, 40, 10)).toMatchObject({ from: [50, 50], to: [10, 60] })
})
