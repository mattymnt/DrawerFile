// The page is never rewritten (PDFium doing it loses spot colors, clips and shadows): additions are
// drawn by PDFium on blank pages, and pdf-lib lays those over the original ones.
import { degrees, PDFDocument, type PDFPage } from 'pdf-lib'
import { decodeImage, encodeImage } from '../../core/image'
import { loadEngine, PdfFile, scratch, type Rect } from '../../core/pdfium'
import { ToolError } from '../../core/types'
import { LINE_HEIGHT, type Edit, type Options } from './edits'
import { fontFile, metrics, missingLetters } from './fonts'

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
  return { width: sideways ? h : w, height: sideways ? w : h, place: { ...origin, rotate: degrees(turn) } }
}

const FILL = 1 // FPDF_FILLMODE_ALTERNATE
const ROUND = 1 // line cap and join
const TRUETYPE = 2

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]

/** One PDF with a sheet for each changed page, fonts stored once. */
async function draw(sheets: { width: number; height: number; edits: Edit[] }[], fonts: Map<string, Uint8Array>, images: (file: File) => Promise<EncodedImage>) {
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
          for (const [row, line] of edit.text.split('\n').entries()) {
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
  { edits }: Options,
  loadFont: (name: string) => Promise<Uint8Array>,
  images: (file: File) => Promise<EncodedImage> = encodePicture,
): Promise<Uint8Array> {
  // PDFium says whether the file is broken, locked by a password or only closed to changes
  const source = await PdfFile.open(bytes)
  const locked = source.engine.EPDF_IsEncrypted(source.handle)
  source.close()
  if (!edits.length) return bytes
  if (locked) throw new ToolError('protected') // pdf-lib can't decrypt

  const fonts = new Map<string, Uint8Array>()
  for (const edit of edits) {
    if (edit.kind !== 'text') continue
    const name = fontFile(edit)
    if (!fonts.has(name)) fonts.set(name, await loadFont(name))
    if (missingLetters(fonts.get(name)!, edit.text)) throw new ToolError('letters')
  }

  const doc = await PDFDocument.load(bytes, { updateMetadata: false }).catch(() => {
    throw new ToolError('unreadable')
  })
  const pages = [...new Set(edits.map((e) => e.page))].map((index) => {
    const page = doc.getPage(index)
    return { page, ...shown(page), edits: edits.filter((e) => e.page === index) }
  })
  const drawn = await draw(pages, fonts, images)
  const sheets = await doc.embedPdf(drawn, pages.map((_, i) => i))
  pages.forEach(({ page, place }, i) => page.drawPage(sheets[i], place))
  return doc.save({ updateFieldAppearances: false })
}
