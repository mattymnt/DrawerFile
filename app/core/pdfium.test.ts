import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { beforeAll, expect, test } from 'vitest'
import process, { addPassword, removePassword } from '../tools/pdf-password/process'
import { loadEngine, PdfFile, type Rect } from './pdfium'

const fixture = (name: string) => new Uint8Array(readFileSync(`tests/fixtures/pdf/${name}.pdf`))
const latin1 = (bytes: Uint8Array) => Buffer.from(bytes).toString('latin1')
async function textWithPdfjs(bytes: Uint8Array) {
  const doc = await getDocument({ data: bytes.slice() }).promise // pdf.js takes ownership of the buffer
  const content = await (await doc.getPage(1)).getTextContent()
  return content.items.map((item) => ('str' in item ? item.str : '')).join('')
}

beforeAll(async () => {
  const wasm = readFileSync(createRequire(import.meta.url).resolve('@embedpdf/pdfium/pdfium.wasm'))
  await loadEngine(new Uint8Array(wasm).buffer)
})

test('a password is added, asked for and removed', async () => {
  const locked = await addPassword(fixture('browser'), 'pässword')
  await expect(PdfFile.open(locked)).rejects.toMatchObject({ code: 'encrypted' })
  await expect(PdfFile.open(locked, 'x')).rejects.toMatchObject({ code: 'password-wrong' })
  expect(await textWithPdfjs(await removePassword(locked, 'pässword'))).toContain('Fattura 4821')
})

test('AES-256 is used', async () => {
  expect(latin1(await addPassword(fixture('browser'), 'a'))).toMatch(/AESV3/)
})

test('a broken file is unreadable', async () => {
  await expect(PdfFile.open(new TextEncoder().encode('not a pdf'))).rejects.toMatchObject({ code: 'unreadable' })
})

test('owner-only PDFs open and stay readable after saving', async () => {
  const pdf = await PdfFile.open(fixture('owner-only'))
  expect(await textWithPdfjs(pdf.save())).toContain('Fattura 4821')
  pdf.close()
})

test('coordinates of a rotated page survive a round trip', async () => {
  const straight = await PdfFile.open(fixture('browser'))
  const rotated = await PdfFile.open(fixture('rotated'))
  const { width, height } = straight.pageSize(0)
  expect(rotated.pageSize(0).width).toBeCloseTo(height, 1)
  expect(rotated.pageSize(0).height).toBeCloseTo(width, 1)
  const box = { x: 10, y: 20, w: 30, h: 40 }
  const back = rotated.toDisplay(0, rotated.toPdf(0, box))
  for (const [key, value] of Object.entries(box)) expect(back[key as keyof Rect]).toBeCloseTo(value, 1)
  // the top left corner as displayed, after a quarter turn clockwise, is the bottom left of the PDF page
  const corner = rotated.toPdf(0, { x: 0, y: 0, w: 1, h: 1 })
  expect(corner.l).toBeCloseTo(0, 1)
  expect(corner.b).toBeCloseTo(0, 1)
  straight.close()
  rotated.close()
})

test('100 opens and closes do not grow the memory by more than 10 MB', async () => {
  const engine = await loadEngine()
  const bytes = fixture('browser')
  const cycle = async () => {
    const pdf = await PdfFile.open(bytes)
    pdf.page(0, () => {})
    pdf.save()
    pdf.close()
  }
  await cycle()
  const before = engine.pdfium.HEAPU8.byteLength
  for (let i = 0; i < 100; i++) await cycle()
  expect(engine.pdfium.HEAPU8.byteLength - before).toBeLessThanOrEqual(10 * 1024 * 1024)
})

test('a password too long for other readers is refused', async () => {
  const file = new File([fixture('browser')], 'a.pdf')
  await expect(process([file], { mode: 'add', password: 'à'.repeat(64) }, () => {})).rejects.toMatchObject({ code: 'password-long' })
})
