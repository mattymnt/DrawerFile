import { expect, test } from 'vitest'
import { move, remove, turn, type PageItem } from './order'

const pages: PageItem[] = [{ source: 0, turns: 0 }, { source: 1, turns: 0 }, { source: 2, turns: 0 }]
const sources = (list: PageItem[]) => list.map((p) => p.source)

test('moves a page, staying inside the list', () => {
  expect(sources(move(pages, 2, 0))).toEqual([2, 0, 1])
  expect(sources(move(pages, 0, 1))).toEqual([1, 0, 2])
  expect(move(pages, 0, -1)).toBe(pages)
  expect(move(pages, 2, 3)).toBe(pages)
})

test('four quarter turns are none', () => {
  let list = turn(pages, 1)
  expect(list[1].turns).toBe(1)
  for (let i = 0; i < 3; i++) list = turn(list, 1)
  expect(list).toEqual(pages)
})

test('the last page cannot be removed', () => {
  expect(sources(remove(pages, 1))).toEqual([0, 2])
  const one = [pages[0]]
  expect(remove(one, 0)).toBe(one)
})
