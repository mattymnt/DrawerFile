import { PDFDocument } from 'pdf-lib'
import { expect, test } from 'vitest'
import type { OutputFile } from '../../core/types'
import process from './process'
import { parseRanges } from './ranges'

/** PDF con una pagina per ogni larghezza, così l'ordine si riconosce. */
async function pdf(name: string, widths: number[], encrypted = false) {
  const doc = await PDFDocument.create()
  for (const w of widths) doc.addPage([w, 100])
  if (encrypted) doc.context.trailerInfo.Encrypt = doc.context.register(doc.context.obj({}))
  return new File([(await doc.save()) as Uint8Array<ArrayBuffer>], name)
}
const widths = async (file: OutputFile) => (await PDFDocument.load(await file.blob.arrayBuffer())).getPages().map((p) => p.getWidth())

test('intervalli', () => {
  expect(parseRanges('1-3, 5', 6)).toEqual([[1, 2, 3], [5]])
  expect(parseRanges('', 2)).toEqual([[1], [2]])
  expect(() => parseRanges('4-2', 6)).toThrow('pages')
  expect(() => parseRanges('9', 6)).toThrow('pages')
})
test('unisce nell’ordine dato e divide per intervalli', async () => {
  const [merged] = (await process([await pdf('b.pdf', [30, 40]), await pdf('a.pdf', [10])], { ranges: '' }, () => {})) as OutputFile[]
  expect(merged.name).toBe('b.pdf')
  expect(await widths(merged)).toEqual([30, 40, 10])
  const parts = (await process([await pdf('c.pdf', [10, 20, 30])], { ranges: '2-3, 1' }, () => {})) as OutputFile[]
  expect(parts.map((p) => p.name)).toEqual(['c-2-3.pdf', 'c-1.pdf'])
  expect(await widths(parts[0])).toEqual([20, 30])
})
test('un PDF protetto dà encrypted', async () => {
  await expect(process([await pdf('p.pdf', [10], true)], { ranges: '' }, () => {})).rejects.toThrow('encrypted')
})
