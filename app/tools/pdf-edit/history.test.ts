import { expect, test } from 'vitest'
import type { Edit } from './edits'
import { commit, redo, start, undo } from './history'
import { bounds, translate } from './edits'

const one = (id: string): Edit[] => [{ id, page: 0, kind: 'text', x: 1, y: 2, text: 'a', size: 10, color: '#000000', family: 'sans', bold: false, italic: false }]

test('undo and redo walk the steps; a new step clears the future', () => {
  const two = commit(commit(start([]), one('a')), one('b'))
  expect(undo(two).now).toEqual(one('a'))
  expect(redo(undo(two)).now).toEqual(one('b'))
  expect(commit(undo(two), one('c')).future).toEqual([])
})

test('at the ends nothing changes, and at most 100 steps are kept', () => {
  const empty = start([])
  expect(undo(empty)).toBe(empty)
  expect(redo(empty)).toBe(empty)
  let history = empty
  for (let i = 0; i < 150; i++) history = commit(history, one(String(i)))
  expect(history.past).toHaveLength(100)
})

test('every kind of edit moves with its box', () => {
  const style = { id: 'x', page: 0, color: '#000000', width: 2 }
  const edits: Edit[] = [
    { ...style, kind: 'highlight', rects: [{ x: 10, y: 10, w: 5, h: 5 }, { x: 20, y: 30, w: 5, h: 5 }] },
    { ...style, kind: 'pen', strokes: [[[10, 10], [25, 35]]] },
    { ...style, kind: 'shape', shape: 'line', from: [25, 10], to: [10, 35] },
    { ...style, kind: 'image', rect: { x: 10, y: 10, w: 15, h: 25 }, file: new File([], 'a'), signature: false },
  ]
  for (const edit of edits) {
    expect(bounds(edit)).toEqual({ x: 10, y: 10, w: 15, h: 25 })
    expect(bounds(translate(edit, 3, -4))).toEqual({ x: 13, y: 6, w: 15, h: 25 })
  }
})
