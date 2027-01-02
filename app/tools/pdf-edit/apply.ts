// The page is never rewritten (PDFium doing it loses spot colors, clips and shadows): additions are
// drawn by PDFium on blank pages, and pdf-lib lays those over the original ones.
import { degrees, PDFArray, PDFCheckBox, PDFDocument, PDFDropdown, PDFHexString, PDFName, PDFOptionList, PDFRadioGroup, PDFString, PDFTextField, type PDFEmbeddedPage, type PDFField, type PDFForm, type PDFPage, type PDFWidgetAnnotation } from 'pdf-lib'
import { decodeImage, encodeImage } from '../../core/image'
import { loadEngine, PdfFile, scratch, type Rect } from '../../core/pdfium'
import { ToolError } from '../../core/types'
import { bounds, isAddition, LINE_HEIGHT, type Addition, type Edit, type Options } from './edits'
import { fontFile, metrics, missingLetters, widthOf } from './fonts'
import { balance, bake } from './page'

export type EncodedImage = { bytes: Uint8Array; type: 'jpg' | 'png' }

/** Decoded like everywhere else, so phone photos are the right way up; JPG unless it has transparency. */
async function encodePicture(file: File): Promise<EncodedImage> {
  const pixels = await decodeImage(file)
  let type: 'jpg' | 'png' = 'jpg'
  for (let i = 3; i < pixels.data.length; i += 4) if (pixels.data[i] < 255) { type = 'png'; break }
  return { bytes: new Uint8Array(await (await encodeImage(pixels, type, 92)).arrayBuffer()), type }
}

/** The part of the page that is shown, and how it is turned. */
function shown(page: PDFPage) {
  const media = page.getMediaBox()
  const crop = page.getCropBox()
  const x = Math.max(media.x, crop.x)
  const y = Math.max(media.y, crop.y)
  const w = Math.min(media.x + media.width, crop.x + crop.width) - x
  const h = Math.min(media.y + media.height, crop.y + crop.height) - y
  const turn = ((page.getRotation().angle % 360) + 360) % 360
  const sideways = turn === 90 || turn === 270
  // where to put the bottom left corner of a sheet as big as the page looks
  const origin = { 0: { x, y }, 90: { x: x + w, y }, 180: { x: x + w, y: y + h }, 270: { x, y: y + h } }[turn as 0 | 90 | 180 | 270]
  return { width: sideways ? h : w, height: sideways ? w : h, place: { ...origin, rotate: degrees(turn) }, box: { x, y, w, h }, turn }
}

const FILL = 1 // FPDF_FILLMODE_ALTERNATE
const ROUND = 1 // line cap and join
const TRUETYPE = 2

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]

const color = (value: unknown) => {
  if (!(value instanceof PDFArray)) return
  const parts = value.asArray().map((n) => Math.round(Number(String(n)) * 255))
  const [r, g, b] = parts.length === 1 ? [parts[0], parts[0], parts[0]] : parts
  if (parts.length === 1 || parts.length === 3) return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

type Sheet = { width: number; height: number; edits: Addition[] }
type Look = Sheet & { widget: PDFWidgetAnnotation; turn: number }
type Filled = { field: PDFField; value: string }

const SMALLEST = 4
const PAD = 2

/** Lines no wider than asked, words kept whole when they fit. */
function wrap(font: Uint8Array, text: string, size: number, width: number) {
  return text.split('\n').flatMap((paragraph) => {
    const lines = ['']
    for (const word of paragraph.split(' ')) {
      const joined = lines.at(-1) ? `${lines.at(-1)} ${word}` : word
      if (widthOf(font, joined, size) <= width) lines[lines.length - 1] = joined
      else {
        if (lines.at(-1)) lines.push('')
        for (const letter of word) {
          if (lines.at(-1) && widthOf(font, lines.at(-1) + letter, size) > width) lines.push('')
          lines[lines.length - 1] += letter
        }
      }
    }
    return lines
  })
}

/** What a filled text or choice field shows. PDFium leaves it empty, so it is drawn like the additions. */
function look(font: Uint8Array, widget: PDFWidgetAnnotation, { field, value }: Filled, form: PDFForm): Look {
  const { width: w, height: h } = widget.getRectangle()
  const marks = widget.getAppearanceCharacteristics()
  const turn = (((marks?.getRotation() ?? 0) % 360) + 360) % 360
  const [width, height] = turn === 90 || turn === 270 ? [h, w] : [w, h]
  const base = { id: '', page: 0 }
  const edits: Addition[] = []
  const background = color(marks?.dict.lookup(PDFName.of('BG')))
  const border = color(marks?.dict.lookup(PDFName.of('BC')))
  if (background) edits.push({ ...base, kind: 'highlight', color: background, rects: [{ x: 0, y: 0, w: width, h: height }] })
  if (border) edits.push({ ...base, kind: 'shape', shape: 'rect', color: border, width: 1, from: [0.5, 0.5], to: [width - 0.5, height - 0.5] })
  const many = field instanceof PDFTextField && field.isMultiline()
  const cells = field instanceof PDFTextField && field.isCombed() ? field.getMaxLength() : undefined
  const align = Number(String(widget.dict.lookup(PDFName.of('Q')) ?? field.acroField.dict.lookup(PDFName.of('Q')) ?? form.acroForm.dict.lookup(PDFName.of('Q')) ?? 0))
  const asked = Number((widget.getDefaultAppearance() ?? field.acroField.getDefaultAppearance())?.match(/([\d.]+)\s+Tf/)?.[1])
  // shortcut: the text color is always black
  let size = asked || Math.min(12, many ? 12 : height * 0.65)
  const write = (text: string, x: number, y: number) => edits.push({ ...base, kind: 'text', x, y, text, size, color: '#000000', family: 'sans', bold: false, italic: false })
  if (cells) {
    const cell = width / cells
    const letters = [...value].slice(0, cells)
    while (size > SMALLEST && letters.some((l) => widthOf(font, l, size) > cell)) size *= 0.9
    letters.forEach((letter, i) => write(letter, i * cell + (cell - widthOf(font, letter, size)) / 2, (height - size * LINE_HEIGHT) / 2))
  } else {
    // everything typed must be seen: the size goes down until it fits
    const room = width - PAD * 2
    const single = value.replaceAll('\n', ' ')
    let lines = many ? wrap(font, value, size, room) : [single]
    const over = () => (many ? lines.length * size * LINE_HEIGHT > height : widthOf(font, single, size) > room)
    while (size > SMALLEST && over()) {
      size *= 0.9
      if (many) lines = wrap(font, value, size, room)
    }
    lines.forEach((line, i) => {
      const free = room - widthOf(font, line, size)
      write(line, PAD + (align === 1 ? free / 2 : align === 2 ? free : 0), many ? 1 + i * size * LINE_HEIGHT : (height - size * LINE_HEIGHT) / 2)
    })
  }
  return { widget, turn, width, height, edits }
}

const choices = (field: PDFField) =>
  field instanceof PDFDropdown || field instanceof PDFOptionList
    ? field.acroField.getOptions().map(({ value, display }) => ({ code: value, label: (display ?? value).decodeText() }))
    : []

/** Puts the values in the fields; returns those whose look has to be drawn. */
function fill(doc: PDFDocument, values: (Edit & { kind: 'field' })[]): Filled[] {
  const form = doc.getForm()
  const all = form.getFields().flatMap((field) => field.acroField.getWidgets().map((widget) => ({ field, widget })))
  const texts = new Map<PDFField, string>()
  const toggles = new Map<PDFField, { widget: PDFWidgetAnnotation; value: boolean }[]>()
  for (const { page, annotation, value } of values) {
    const dict = doc.getPage(page).node.Annots()!.lookup(annotation)
    const found = all.find(({ widget }) => widget.dict === dict)
    if (!found) throw new ToolError('unknown')
    const { field, widget } = found
    if (field instanceof PDFCheckBox || field instanceof PDFRadioGroup) toggles.set(field, [...(toggles.get(field) ?? []), { widget, value: value === true }])
    else {
      const max = field instanceof PDFTextField ? field.getMaxLength() : undefined
      const text = max === undefined ? String(value) : String(value).slice(0, max)
      field.acroField.dict.set(PDFName.of('V'), choices(field).find((c) => c.label === text)?.code ?? PDFHexString.fromText(text))
      field.acroField.dict.delete(PDFName.of('I')) // the old selection of a list
      texts.set(field, text)
    }
  }
  // written by hand: pdf-lib refuses the second value of boxes that share a name
  for (const [field, states] of toggles) {
    const ticked = states.find((s) => s.value)
    if (!ticked && field instanceof PDFRadioGroup) continue
    const on = ticked ? ticked.widget.getOnValue() ?? PDFName.of('Yes') : PDFName.of('Off')
    field.acroField.dict.set(PDFName.of('V'), on)
    for (const widget of (field as PDFCheckBox | PDFRadioGroup).acroField.getWidgets()) widget.dict.set(PDFName.of('AS'), widget.getOnValue() === on ? on : PDFName.of('Off'))
  }
  return [...texts].map(([field, value]) => ({ field, value }))
}

/** Values of the file that have no drawing: without one they would disappear. */
function undrawn(doc: PDFDocument, done: Filled[]): Filled[] {
  return doc.getForm().getFields().flatMap((field) => {
    if (done.some((d) => d.field === field) || !(field instanceof PDFTextField || field instanceof PDFDropdown || field instanceof PDFOptionList)) return []
    if (field.acroField.getWidgets().every((widget) => widget.getAppearances()?.normal)) return []
    const stored = field.acroField.dict.lookup(PDFName.of('V')) ?? field.acroField.getInheritableAttribute(PDFName.of('V'))
    if (!(stored instanceof PDFString || stored instanceof PDFHexString) || !stored.decodeText()) return []
    const value = choices(field).find((c) => c.code.decodeText() === stored.decodeText())?.label ?? stored.decodeText()
    return [{ field, value }]
  })
}

/** A rectangle of the page's own coordinates, as it is displayed. */
function displayed(page: PDFPage, [x0, y0, x1, y1]: number[]): Rect {
  const { box, turn, height } = shown(page)
  const point = (px: number, py: number) => {
    const [u, v] = turn === 90 ? [py - box.y, box.x + box.w - px] : turn === 180 ? [box.x + box.w - px, box.y + box.h - py]
      : turn === 270 ? [box.y + box.h - py, px - box.x] : [px - box.x, py - box.y]
    return [u, height - v]
  }
  const [ax, ay] = point(x0, y0)
  const [bx, by] = point(x1, y1)
  return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) }
}

/** Turns into page content the fields that an addition covers, also partly. */
function uncover(doc: PDFDocument, page: PDFPage, additions: Addition[], fonts: Map<string, Uint8Array>) {
  const covers = additions.map((edit) => {
    const box = bounds(edit)
    if (edit.kind !== 'text') return box
    return { ...box, w: Math.max(...edit.text.split('\n').map((line) => widthOf(fonts.get(fontFile(edit))!, line, edit.size))) }
  })
  const taken = bake(doc, page, (widget) => {
    const rect = widget.lookup(PDFName.of('Rect'))
    if (!(rect instanceof PDFArray)) return false
    const field = displayed(page, rect.asArray().map((n) => Number(String(n))))
    return covers.some((c) => c.x < field.x + field.w && c.x + c.w > field.x && c.y < field.y + field.h && c.y + c.h > field.y)
  })
  if (!taken.length) return
  const form = doc.getForm()
  for (const field of form.getFields()) {
    const widgets = field.acroField.getWidgets()
    const gone = widgets.flatMap((w, i) => (taken.includes(w.dict) ? [i] : []))
    if (gone.length === widgets.length) form.acroForm.removeField(field.acroField)
    else for (const i of gone.reverse()) field.acroField.removeWidget(i)
  }
}

/** The drawn sheet becomes the widget's appearance, turned like the widget. */
function dress(doc: PDFDocument, { widget, turn, width, height }: Look, sheet: PDFEmbeddedPage) {
  const { width: w, height: h } = widget.getRectangle()
  const place = { 0: [1, 0, 0, 1, 0, 0], 90: [0, 1, -1, 0, height, 0], 180: [-1, 0, 0, -1, width, height], 270: [0, -1, 1, 0, 0, width] }[turn as 0 | 90 | 180 | 270]
  const appearance = doc.context.flateStream(`q ${place.join(' ')} cm /S Do Q`, {
    Type: 'XObject', Subtype: 'Form', BBox: [0, 0, w, h], Resources: { XObject: { S: sheet.ref } },
  })
  widget.setNormalAppearance(doc.context.register(appearance))
}

/** One PDF with a sheet for each changed page, fonts stored once. */
async function draw(sheets: Sheet[], fonts: Map<string, Uint8Array>, images: (file: File) => Promise<EncodedImage>) {
  const engine = await loadEngine()
  const doc = engine.FPDF_CreateNewDocument()
  const loaded = new Map<string, number>()
  const memory: number[] = [] // what the document reads until it is saved
  const keep = (bytes: Uint8Array) => {
    const at = engine.pdfium.wasmExports.malloc(bytes.length || 1)
    if (!at) throw new ToolError('too-large')
    memory.push(at)
    engine.pdfium.HEAPU8.set(bytes, at)
    return at
  }
  try {
    for (const [index, { width, height, edits }] of sheets.entries()) {
      const page = engine.FPDFPage_New(doc, index, width, height)
      const insert = (object: number) => engine.FPDFPage_InsertObject(page, object)
      const stroke = (object: number, color: string, thickness: number) => {
        engine.FPDFPageObj_SetStrokeColor(object, ...rgb(color), 255)
        engine.FPDFPageObj_SetStrokeWidth(object, thickness)
        engine.FPDFPageObj_SetLineCap(object, ROUND)
        engine.FPDFPageObj_SetLineJoin(object, ROUND)
        engine.FPDFPath_SetDrawMode(object, 0, true)
      }
      const path = (points: [number, number][], color: string, thickness: number) => {
        const [first, ...rest] = points
        const object = engine.FPDFPageObj_CreateNewPath(first[0], height - first[1])
        // a single point is a dot
        for (const [x, y] of rest.length ? rest : [first]) engine.FPDFPath_LineTo(object, x, height - y)
        stroke(object, color, thickness)
        insert(object)
      }
      const rectangle = (r: Rect) => engine.FPDFPageObj_CreateNewRect(r.x, height - r.y - r.h, r.w, r.h)

      for (const edit of edits) {
        if (edit.kind === 'text') {
          const name = fontFile(edit)
          const bytes = fonts.get(name)!
          if (!loaded.has(name)) {
            const font = engine.FPDFText_LoadFont(doc, keep(bytes), bytes.length, TRUETYPE, true)
            if (!font) throw new ToolError('unknown')
            loaded.set(name, font)
          }
          const { ascent, descent } = metrics(bytes)
          const first = edit.y + edit.size * ((LINE_HEIGHT + ascent - descent) / 2)
          for (const [row, line] of edit.text.replaceAll('\t', '    ').split('\n').entries()) {
            if (!line) continue
            const object = engine.FPDFPageObj_CreateTextObj(doc, loaded.get(name)!, edit.size)
            scratch(engine, (m) => engine.FPDFText_SetText(object, m.utf16(line)))
            engine.FPDFPageObj_SetFillColor(object, ...rgb(edit.color), 255)
            engine.FPDFPageObj_Transform(object, 1, 0, 0, 1, edit.x, height - first - row * edit.size * LINE_HEIGHT)
            insert(object)
          }
        } else if (edit.kind === 'highlight') {
          for (const r of edit.rects) {
            const object = rectangle(r)
            engine.FPDFPageObj_SetFillColor(object, ...rgb(edit.color), 255)
            engine.FPDFPath_SetDrawMode(object, FILL, false)
            engine.FPDFPageObj_SetBlendMode(object, 'Multiply') // the text below stays readable
            insert(object)
          }
        } else if (edit.kind === 'pen') {
          for (const points of edit.strokes) path(points, edit.color, edit.width)
        } else if (edit.kind === 'shape') {
          const [[x1, y1], [x2, y2]] = [edit.from, edit.to]
          if (edit.shape === 'line') path([edit.from, edit.to], edit.color, edit.width)
          else {
            const object = rectangle({ x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) })
            stroke(object, edit.color, edit.width)
            insert(object)
          }
        } else {
          const { bytes, type } = await images(edit.file)
          const object = engine.FPDFPageObj_NewImageObj(doc)
          const set = type === 'jpg' ? engine.EPDFImageObj_SetJpeg : engine.EPDFImageObj_SetPng
          scratch(engine, (m) => {
            if (!set(0, 0, object, m.bytes(bytes), bytes.length)) throw new ToolError('unreadable')
          })
          const { x, y, w, h } = edit.rect
          engine.FPDFImageObj_SetMatrix(object, w, 0, 0, h, x, height - y - h)
          insert(object)
        }
      }
      if (!engine.FPDFPage_GenerateContent(page)) throw new ToolError('unknown')
      engine.FPDF_ClosePage(page)
    }
    const sheetsFile = new (PdfFile as any)(engine, doc, 0) as PdfFile // same saving as an opened file
    return sheetsFile.save()
  } finally {
    engine.FPDF_CloseDocument(doc)
    memory.forEach((at) => engine.pdfium.wasmExports.free(at))
  }
}

export async function applyEdits(
  bytes: Uint8Array,
  { edits, flatten }: Options,
  loadFont: (name: string) => Promise<Uint8Array>,
  images: (file: File) => Promise<EncodedImage> = encodePicture,
): Promise<Uint8Array> {
  // PDFium says whether the file is broken, locked by a password or only closed to changes
  const source = await PdfFile.open(bytes)
  const locked = source.engine.EPDF_IsEncrypted(source.handle)
  source.close()
  if (!edits.length && !flatten) return bytes
  if (locked) throw new ToolError('protected') // pdf-lib can't decrypt

  const doc = await PDFDocument.load(bytes, { updateMetadata: false }).catch(() => {
    throw new ToolError('unreadable')
  })
  const values = edits.filter((e) => e.kind === 'field')
  const additions = edits.filter(isAddition)
  const typed = values.length ? fill(doc, values) : []
  const old = values.length || flatten ? undrawn(doc, typed) : []

  const fonts = new Map<string, Uint8Array>()
  const fontFor = async (name: string) => fonts.get(name) ?? fonts.set(name, await loadFont(name)).get(name)!
  for (const edit of additions) {
    if (edit.kind !== 'text') continue
    if (missingLetters(await fontFor(fontFile(edit)), edit.text)) throw new ToolError('letters')
  }
  let looks: Look[] = []
  if (typed.length || old.length) {
    const sans = await fontFor('Arimo-Regular.ttf')
    if (typed.some((t) => missingLetters(sans, t.value))) throw new ToolError('letters')
    // a value of the file in another alphabet keeps being drawn by the reader
    const drawable = old.filter((o) => !missingLetters(sans, o.value))
    looks = [...typed, ...drawable].flatMap((each) => each.field.acroField.getWidgets().map((widget) => look(sans, widget, each, doc.getForm())))
    // otherwise readers redraw the fields their own way
    if (drawable.length === old.length) doc.getForm().acroForm.dict.delete(PDFName.of('NeedAppearances'))
  }

  const pages = [...new Set(additions.map((e) => e.page))].map((index) => {
    const page = doc.getPage(index)
    return { page, ...shown(page), edits: additions.filter((e) => e.page === index) }
  })
  const all: Sheet[] = [...looks, ...pages]
  const sheets = all.length ? await doc.embedPdf(await draw(all, fonts, images), all.map((_, i) => i)) : []
  looks.forEach((each, i) => dress(doc, each, sheets[i]))
  await doc.flush() // the sheets must be in the file before they are drawn into pages
  for (const page of new Set([...pages.map((p) => p.page), ...(flatten ? doc.getPages() : [])])) balance(doc, page)
  if (flatten) {
    for (const page of doc.getPages()) bake(doc, page, () => true)
    doc.catalog.delete(PDFName.of('AcroForm'))
  } else {
    // a field is always drawn above the page: one with something written over it becomes part of it
    for (const { page, edits: over } of pages) uncover(doc, page, over, fonts)
  }
  pages.forEach(({ page, place }, i) => page.drawPage(sheets[looks.length + i], place))
  return doc.save({ updateFieldAppearances: false })
}
