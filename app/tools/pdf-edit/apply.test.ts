import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { PDFDocument } from 'pdf-lib'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { beforeAll, expect, test } from 'vitest'
import { loadEngine } from '../../core/pdfium'
import { applyEdits } from './apply'
import type { Edit, Style } from './edits'
import { fontFile, missingLetters } from './fonts'

const fixture = (name: string) => new Uint8Array(readFileSync(`tests/fixtures/pdf/${name}.pdf`))
const font = (name: string) => new Uint8Array(readFileSync(`public/pdf-fonts/${name}`))
const loadFont = async (name: string) => font(name)
const style: Style = { size: 20, color: '#c80000', family: 'sans', bold: false, italic: false }

// no canvas in node: the picture arrives already encoded
const images = async () => ({ bytes: new Uint8Array(readFileSync('tests/fixtures/pdf/alpha.png')), type: 'png' as const })
const apply = (bytes: Uint8Array, edits: Edit[]) => applyEdits(bytes, { edits, flatten: false }, loadFont, images)

async function read(bytes: Uint8Array, number = 1) {
  const doc = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise // pdf.js takes ownership of the buffer
  const page = await doc.getPage(number)
  const viewport = page.getViewport({ scale: 1 })
  const items = (await page.getTextContent()).items.flatMap((item) => {
    if (!('str' in item) || !item.str) return []
    const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5])
    return [{ str: item.str, x, y }]
  })
  const { canvas, context } = (doc as any).canvasFactory.create(Math.round(viewport.width), Math.round(viewport.height))
  await page.render({ canvas, canvasContext: context, viewport }).promise
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)
  const pixel = (x: number, y: number) => [...data.slice((y * width + x) * 4, (y * width + x) * 4 + 3)] as number[]
  /** Tight box of the pixels, inside a search area, that are close to a color. */
  const box = (color: number[], [x0, y0, x1, y1]: number[]) => {
    let found = [Infinity, Infinity, -Infinity, -Infinity]
    for (let y = y0; y < Math.min(y1, height); y++)
      for (let x = x0; x < Math.min(x1, width); x++)
        if (pixel(x, y).every((v, i) => Math.abs(v - color[i]) < 40))
          found = [Math.min(found[0], x), Math.min(found[1], y), Math.max(found[2], x + 1), Math.max(found[3], y + 1)]
    return found
  }
  return { items, pages: doc.numPages, pixel, box }
}
const near = (actual: number[], expected: number[]) => {
  for (const [i, value] of expected.entries()) expect(Math.abs(actual[i] - value), `${actual} vs ${expected}`).toBeLessThanOrEqual(2)
}

beforeAll(async () => {
  const wasm = readFileSync(createRequire(import.meta.url).resolve('@embedpdf/pdfium/pdfium.wasm'))
  await loadEngine(new Uint8Array(wasm).buffer)
})

for (const name of ['browser', 'rotated']) {
  test(`${name}: additions land where they are shown`, async () => {
    const out = await apply(fixture(name), [
      { id: '1', page: 0, kind: 'text', x: 100, y: 200, text: 'Città €\nseconda', ...style },
      { id: '2', page: 0, kind: 'highlight', rects: [{ x: 60, y: 500, w: 120, h: 16 }], color: '#00ff00' },
      { id: '3', page: 0, kind: 'pen', strokes: [[[200, 480], [260, 480]]], color: '#0000ff', width: 4 },
      { id: '4', page: 0, kind: 'shape', shape: 'rect', from: [200, 500], to: [260, 540], color: '#ff00ff', width: 2 },
      { id: '5', page: 0, kind: 'shape', shape: 'line', from: [200, 560], to: [260, 560], color: '#00aaaa', width: 4 },
      { id: '6', page: 0, kind: 'image', rect: { x: 300, y: 460, w: 100, h: 80 }, file: new File([], 'a.png'), signature: false },
    ])
    const page = await read(out)
    // baseline of a CSS line 1.2 times the size, Arimo's ascent and descent
    const baseline = 200 + 20 * 0.9466
    for (const [i, str] of ['Città €', 'seconda'].entries()) {
      const item = page.items.find((found) => found.str === str)!
      near([item.x, item.y], [100, baseline + i * 24])
    }
    near(page.box([0, 255, 0], [50, 490, 190, 525]), [60, 500, 180, 516])
    near(page.box([0, 0, 255], [190, 470, 270, 490]), [198, 478, 262, 482])
    near(page.box([255, 0, 255], [190, 492, 270, 548]), [199, 499, 261, 541])
    near(page.box([0, 170, 170], [190, 550, 270, 570]), [198, 558, 262, 562])
    const original = await read(fixture(name))
    let changed = [Infinity, Infinity, -Infinity, -Infinity]
    for (let y = 450; y < 550; y++)
      for (let x = 290; x < 410; x++)
        if (page.pixel(x, y).join() !== original.pixel(x, y).join())
          changed = [Math.min(changed[0], x), Math.min(changed[1], y), Math.max(changed[2], x + 1), Math.max(changed[3], y + 1)]
    expect(changed[0]).toBeGreaterThanOrEqual(298)
    expect(changed[2]).toBeLessThanOrEqual(402)
    expect(changed[1]).toBeGreaterThanOrEqual(458)
    expect(changed[3]).toBeLessThanOrEqual(542)
    expect(changed[2]).toBeGreaterThan(changed[0])
    // nothing else moved or disappeared
    expect(page.items.slice(0, original.items.length)).toEqual(original.items)
  })
}

test('the highlight leaves the text below readable, and the list is the drawing order', async () => {
  const everything = { x: 0, y: 0, w: 595, h: 150 }
  const original = await read(fixture('browser'))
  const out = await read(await apply(fixture('browser'), [
    { id: '1', page: 0, kind: 'highlight', rects: [everything], color: '#ffff00' },
    { id: '2', page: 0, kind: 'shape', shape: 'line', from: [500, 10], to: [580, 10], color: '#0000ff', width: 6 },
  ]))
  const dark = (p: typeof out) => p.box([0, 0, 0], [0, 0, 400, 150])
  expect(dark(out)).toEqual(dark(original)) // black stays black
  expect(out.pixel(2, 2)).toEqual([255, 255, 0])
  expect(out.pixel(540, 10)).toEqual([0, 0, 255]) // drawn after, so on top
})

test('pages keep their size, number and text without edits; the font is stored once', async () => {
  const doc = await PDFDocument.create()
  for (let i = 0; i < 3; i++) doc.addPage([300, 400])
  const blank = await doc.save()
  expect(await apply(blank, [])).toEqual(blank)
  const text = (page: number): Edit => ({ id: String(page), page, kind: 'text', x: 10, y: 10, text: 'uno', ...style })
  const one = await apply(blank, [text(0)])
  const three = await apply(blank, [text(0), text(1), text(2)])
  expect(three.length - one.length).toBeLessThan(20_000)
  expect((await read(three, 3)).items.map((i) => i.str)).toEqual(['uno'])
})

test('a file that forbids changes is refused', async () => {
  const edit: Edit = { id: '1', page: 0, kind: 'text', x: 1, y: 1, text: 'a', ...style }
  await expect(apply(fixture('owner-only'), [edit])).rejects.toMatchObject({ code: 'protected' })
})

test('letters the fonts do not have are named, and refused', async () => {
  expect(missingLetters(font('Arimo-Regular.ttf'), 'aЖ中\nè€中')).toBe('中')
  expect(fontFile({ ...style, family: 'serif', bold: true, italic: true })).toBe('Tinos-BoldItalic.ttf')
  await expect(apply(fixture('browser'), [{ id: '1', page: 0, kind: 'text', x: 1, y: 1, text: '中', ...style }]))
    .rejects.toMatchObject({ code: 'letters' })
})
