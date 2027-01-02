import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { PDFDocument, PDFHexString, PDFName, PDFString, rgb, StandardFonts } from 'pdf-lib'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { beforeAll, expect, test } from 'vitest'
import { formFields, loadEngine, PdfFile } from '../../core/pdfium'
import { applyEdits } from './apply'
import type { Edit } from './edits'

const loadFont = async (name: string) => new Uint8Array(readFileSync(`public/pdf-fonts/${name}`))
const apply = (bytes: Uint8Array, edits: Edit[], flatten = false) => applyEdits(bytes, { edits, flatten }, loadFont)
const put = (annotation: number, value: string | boolean): Edit => ({ id: `f${annotation}`, page: 0, kind: 'field', annotation, value })
const written: Edit = { id: 't', page: 0, kind: 'text', x: 55, y: 55, text: 'FIRMATO', size: 14, color: '#000000', family: 'sans', bold: false, italic: false }

async function open(bytes: Uint8Array) {
  const page = await (await getDocument({ data: bytes.slice(), verbosity: 0 }).promise).getPage(1)
  const viewport = page.getViewport({ scale: 1 })
  const items = (await page.getTextContent()).items.flatMap((i) => ('str' in i && i.str.trim() ? [{ str: i.str, x: i.transform[4], y: i.transform[5], size: i.transform[0], width: i.width }] : []))
  const canvas = (await getDocument({ data: bytes.slice(), verbosity: 0 }).promise as any).canvasFactory.create(viewport.width, viewport.height)
  await page.render({ canvas: canvas.canvas, canvasContext: canvas.context, viewport }).promise
  const { data, width } = canvas.context.getImageData(0, 0, viewport.width, viewport.height)
  const dark = (x0: number, y0: number, x1: number, y1: number) => {
    let n = 0
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (data[(y * width + x) * 4] < 100) n++
    return n
  }
  return { items, dark, text: items.map((i) => i.str).join(' ') }
}
/** A page 300 x 400, fields built by the caller. */
async function form(build: (doc: PDFDocument) => void | Promise<void>) {
  const doc = await PDFDocument.create()
  doc.addPage([300, 400])
  await build(doc)
  return doc.save({ updateFieldAppearances: true })
}

beforeAll(async () => {
  const wasm = readFileSync(createRequire(import.meta.url).resolve('@embedpdf/pdfium/pdfium.wasm'))
  await loadEngine(new Uint8Array(wasm).buffer)
})

const long = 'questa frase lunga scritta da chi compila il modulo deve restare tutta visibile nel campo'

test('long text wraps in a multiline field and shrinks in a single line one', async () => {
  const source = await form((doc) => {
    const many = doc.getForm().createTextField('note')
    many.enableMultiline()
    many.addToPage(doc.getPage(0), { x: 50, y: 250, width: 200, height: 100 })
    many.setFontSize(10)
    doc.getForm().createTextField('via').addToPage(doc.getPage(0), { x: 50, y: 150, width: 80, height: 20 })
  })
  const out = await open(await apply(source, [put(0, long), put(1, 'Via Alessandro Manzoni 12')], true))
  expect(out.items.filter((i) => i.y > 250).map((i) => i.str).join(' ').replace(/ +/g, ' ')).toBe(long)
  for (const item of out.items) expect(item.x + item.width).toBeLessThanOrEqual(item.y > 250 ? 250 : 130)
  expect(out.text).toContain('Via Alessandro Manzoni 12')
})

test('two checkboxes with one name and different values: one is ticked, and it saves', async () => {
  const source = await form((doc) => {
    const box = doc.getForm().createCheckBox('si')
    box.addToPage(doc.getPage(0), { x: 50, y: 300, width: 20, height: 20 })
    box.addToPage(doc.getPage(0), { x: 100, y: 300, width: 20, height: 20 })
    const widget = box.acroField.getWidgets()[1]
    const states = widget.getAppearances()!.normal as any
    states.set(PDFName.of('No'), states.get(PDFName.of('Yes')))
    states.delete(PDFName.of('Yes'))
  })
  const reading = await PdfFile.open(source)
  expect(formFields(reading, 0).map((f) => f.on)).toEqual(['Yes', 'No'])
  reading.close()
  const out = await PdfFile.open(await apply(source, [put(0, false), put(1, true)]))
  expect(formFields(out, 0).map((f) => f.value)).toEqual([false, true])
  out.close()
})

test('what is written over a field stays visible', async () => {
  const source = await form((doc) => {
    doc.getForm().createTextField('firma').addToPage(doc.getPage(0), { x: 40, y: 320, width: 200, height: 40, backgroundColor: rgb(1, 1, 1), borderWidth: 0 })
    doc.getForm().createTextField('altro').addToPage(doc.getPage(0), { x: 40, y: 100, width: 200, height: 40 })
  })
  const out = await apply(source, [written])
  expect((await open(out)).dark(55, 55, 130, 70)).toBeGreaterThan(30)
  // only the covered field stopped being one
  expect((await PDFDocument.load(out)).getForm().getFields().map((f) => f.getName())).toEqual(['altro'])
})

test('freezing a form with a signature field and hidden fields works', async () => {
  const source = await form((doc) => {
    const page = doc.getPage(0)
    const secret = doc.getForm().createTextField('nascosto')
    secret.addToPage(page, { x: 50, y: 300, width: 100, height: 20 })
    secret.setText('NASCOSTO')
    secret.acroField.getWidgets()[0].dict.set(PDFName.of('F'), doc.context.obj(2))
    const signature = doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Widget', FT: 'Sig', T: PDFString.of('sig'), Rect: [50, 100, 200, 140], P: page.ref }))
    page.node.addAnnot(signature)
    doc.getForm().acroForm.addField(signature)
  })
  const reading = await PdfFile.open(source)
  expect(formFields(reading, 0)).toEqual([])
  reading.close()
  const out = await apply(source, [], true)
  expect((await open(out)).text).not.toContain('NASCOSTO')
  expect((await PDFDocument.load(out)).catalog.has(PDFName.of('AcroForm'))).toBe(false)
})

test('values that had no drawing of their own stay visible when another field is filled', async () => {
  const doc = await PDFDocument.create()
  const page = doc.addPage([300, 400])
  const fields = doc.getForm()
  for (const [name, y] of [['prima', 300], ['seconda', 250]] as const) fields.createTextField(name).addToPage(page, { x: 50, y, width: 200, height: 24 })
  const first = fields.getTextField('prima').acroField
  first.dict.set(PDFName.of('V'), PDFHexString.fromText('Precompilato'))
  first.getWidgets()[0].dict.delete(PDFName.of('AP'))
  fields.acroForm.dict.set(PDFName.of('NeedAppearances'), doc.context.obj(true))
  const source = await doc.save({ updateFieldAppearances: false })
  expect((await open(await apply(source, [put(1, 'Nuovo')], true))).text).toContain('Precompilato')
})

test('a list saves the value behind the label, and shows the label', async () => {
  const source = await form((doc) => {
    const list = doc.getForm().createDropdown('paese')
    list.addToPage(doc.getPage(0), { x: 50, y: 300, width: 100, height: 24 })
    list.acroField.setOptions([{ value: PDFHexString.fromText('IT'), display: PDFHexString.fromText('Italia') }, { value: PDFHexString.fromText('FR'), display: PDFHexString.fromText('Francia') }])
    list.acroField.dict.set(PDFName.of('V'), PDFHexString.fromText('IT'))
  })
  const reading = await PdfFile.open(source)
  expect(formFields(reading, 0)[0]).toMatchObject({ value: 'Italia', options: ['Italia', 'Francia'] })
  reading.close()
  const out = await apply(source, [put(0, 'Francia')])
  expect((await PDFDocument.load(out)).getForm().getDropdown('paese').acroField.getValues().map((v) => v.decodeText())).toEqual(['FR'])
  expect((await open(await apply(source, [put(0, 'Francia')], true))).text).toContain('Francia')
})

for (const leftover of ['0.25 0 0 0.25 0 0 cm q', 'Q 0.25 0 0 0.25 0 0 cm']) {
  test(`additions land right on a page that ends with "${leftover}"`, async () => {
    const doc = await PDFDocument.create()
    const page = doc.addPage([300, 400])
    page.node.addContentStream(doc.context.register(doc.context.stream(`BT ET (q Q) pop ${leftover}`.replace(' pop', ''))))
    const [item] = (await open(await apply(await doc.save(), [written]))).items
    expect(item.x).toBeCloseTo(55, 0)
    expect(item.size).toBeCloseTo(14, 1)
  })
}

test('boxes of a comb field get one letter each; alignment is followed', async () => {
  const source = await form(async (doc) => {
    const comb = doc.getForm().createTextField('codice')
    comb.setMaxLength(4)
    comb.addToPage(doc.getPage(0), { x: 50, y: 300, width: 200, height: 20 })
    comb.enableCombing()
    comb.acroField.getWidgets()[0].dict.set(PDFName.of('MaxLen'), doc.context.obj(4)) // as in a field merged with its widget
    const right = doc.getForm().createTextField('importo')
    right.addToPage(doc.getPage(0), { x: 50, y: 200, width: 200, height: 20 })
    right.acroField.dict.set(PDFName.of('Q'), doc.context.obj(2))
    await doc.embedFont(StandardFonts.Helvetica)
  })
  const reading = await PdfFile.open(source)
  expect(formFields(reading, 0)[0].maxLength).toBe(4)
  reading.close()
  const out = await open(await apply(source, [put(0, 'ABCD'), put(1, '12,50')], true))
  for (const [i, letter] of [...'ABCD'].entries()) {
    const item = out.items.find((found) => found.str === letter)!
    expect(item.x + item.width / 2).toBeCloseTo(75 + i * 50, 0)
  }
  const amount = out.items.find((i) => i.str === '12,50')!
  expect(amount.x + amount.width).toBeCloseTo(248, 0)
})
