import { expect, test } from 'vitest'
import { assertUnique, getTool, searchTools, sortTools, toolPaths, toolsForFiles, tools } from './registry'
import type { ToolMeta, ToolText } from './types'

const text = (slug: string, title: string, keywords: string[] = []): ToolText => ({
  slug, title, keywords, seoTitle: title, description: `${title}.`, action: 'x', steps: ['a', 'b', 'c'], faq: [],
})
const fake = (id: string, accept: string[], multiple: boolean, title: string, keywords: string[] = []): ToolMeta => ({
  id, accept, multiple, category: 'image',
  text: { it: text(id, title, keywords), en: text(`${id}-en`, title, keywords) },
})
const convert = fake('convert', ['.heic', '.png'], true, 'Converti immagine', ['perché'])
const upscale = fake('upscale', ['.png'], false, 'Ingrandisci foto')
const audio = fake('audio', ['.mp3'], true, 'Converti audio')
const all = [convert, upscale, audio]
const ids = (r: ToolMeta[]) => r.map((t) => t.id)

test('searches by format, ignoring case and accents', () => {
  expect(ids(searchTools('it', 'heic', all))).toEqual(['convert'])
  expect(ids(searchTools('it', 'PERCHÉ', all))).toEqual(ids(searchTools('it', 'perche', all)))
  expect(ids(searchTools('it', 'perche', all))).toEqual(['convert'])
})

test('all words must match; empty search returns everything', () => {
  expect(ids(searchTools('it', 'converti audio', all))).toEqual(['audio'])
  expect(ids(searchTools('it', '   ', all))).toEqual(['convert', 'upscale', 'audio'])
})

test('filters tools by the dropped files', () => {
  expect(ids(toolsForFiles([{ name: 'a.HEIC' }], all))).toEqual(['convert'])
  expect(ids(toolsForFiles([{ name: 'a.png' }], all))).toEqual(['convert', 'upscale'])
  expect(ids(toolsForFiles([{ name: 'a.png' }, { name: 'b.png' }], all))).toEqual(['convert'])
  expect(ids(toolsForFiles([{ name: 'a.png' }, { name: 'b.mp3' }], all))).toEqual([])
  expect(ids(toolsForFiles([{ name: 'senzaestensione' }], all))).toEqual([])
})

test('duplicate ids or addresses are an error', () => {
  expect(() => assertUnique([convert, convert])).toThrow(/convert/)
  expect(() => assertUnique([convert, { ...upscale, text: convert.text }])).toThrow(/convert/)
  expect(() => assertUnique(all)).not.toThrow()
})

test('the real registry is consistent', () => {
  expect(() => assertUnique(tools)).not.toThrow()
  expect(toolPaths()).toHaveLength(tools.length * 2)
  expect(getTool('it', 'non-esiste')).toBeUndefined()
})

test('most used first in their order, then by title', () => {
  const list = [{ ...audio }, { ...upscale, top: 2 }, { ...convert, top: 1 }, fake('zoom', ['.png'], false, 'Aaa')]
  expect(ids(sortTools(list, 'it'))).toEqual(['convert', 'upscale', 'zoom', 'audio'])
})

test('a drawer shows at most six most used tools, each with its own place', () => {
  for (const category of ['image', 'video', 'audio', 'pdf']) {
    const tops = tools.filter((t) => t.category === category && t.top).map((t) => t.top!)
    expect(tops.length).toBeLessThanOrEqual(6)
    expect(new Set(tops).size).toBe(tops.length)
  }
})

test('every tool has its own search title, short enough for a result page', () => {
  for (const lang of ['it', 'en'] as const) {
    const titles = tools.map((t) => t.text[lang].seoTitle)
    expect(new Set(titles).size).toBe(tools.length)
    for (const title of titles) expect(`${title} | DrawerFile`.length, title).toBeLessThanOrEqual(65)
  }
})
