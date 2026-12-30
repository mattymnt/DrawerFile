import { expect, test } from 'vitest'
import { assertUnique, getTool, searchTools, toolPaths, toolsForFiles, tools } from './registry'
import type { ToolMeta, ToolText } from './types'

const text = (slug: string, title: string, keywords: string[] = []): ToolText => ({
  slug, title, keywords, description: `${title}.`, action: 'x', steps: ['a', 'b', 'c'], faq: [],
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

test('cerca per formato, ignorando maiuscole e accenti', () => {
  expect(ids(searchTools('it', 'heic', all))).toEqual(['convert'])
  expect(ids(searchTools('it', 'PERCHÉ', all))).toEqual(ids(searchTools('it', 'perche', all)))
  expect(ids(searchTools('it', 'perche', all))).toEqual(['convert'])
})

test('tutte le parole devono corrispondere; ricerca vuota restituisce tutto', () => {
  expect(ids(searchTools('it', 'converti audio', all))).toEqual(['audio'])
  expect(ids(searchTools('it', '   ', all))).toEqual(['convert', 'upscale', 'audio'])
})

test('filtra i tool in base ai file lasciati', () => {
  expect(ids(toolsForFiles([{ name: 'a.HEIC' }], all))).toEqual(['convert'])
  expect(ids(toolsForFiles([{ name: 'a.png' }], all))).toEqual(['convert', 'upscale'])
  expect(ids(toolsForFiles([{ name: 'a.png' }, { name: 'b.png' }], all))).toEqual(['convert'])
  expect(ids(toolsForFiles([{ name: 'a.png' }, { name: 'b.mp3' }], all))).toEqual([])
  expect(ids(toolsForFiles([{ name: 'senzaestensione' }], all))).toEqual([])
})

test('id o indirizzi duplicati sono un errore', () => {
  expect(() => assertUnique([convert, convert])).toThrow(/convert/)
  expect(() => assertUnique([convert, { ...upscale, text: convert.text }])).toThrow(/convert/)
  expect(() => assertUnique(all)).not.toThrow()
})

test('il registro reale è coerente', () => {
  expect(() => assertUnique(tools)).not.toThrow()
  expect(toolPaths()).toHaveLength(tools.length * 2)
  expect(getTool('it', 'non-esiste')).toBeUndefined()
})
