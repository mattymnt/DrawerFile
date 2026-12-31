import { renameTo } from '../../core/download'
import { eachFile } from '../../core/each-file'
import { imageObjects, PdfFile, rawImage, scratch, takePixels } from '../../core/pdfium'
import type { OutputFile, ProcessFn } from '../../core/types'
import { mergeCopies } from './merge-copies'
import { levels, target, type Level } from './plan'
import type { Options } from './Tool'

// gray, RGB, their calibrated and ICC versions: CMYK, palettes and black and white stay as they are
const SAFE_COLORS = [1, 2, 4, 5, 7]

/** JPG of the image at the size it needs, or null if it can't be converted safely. */
async function smaller(pdf: PdfFile, page: number, object: number, shown: { width: number; height: number }, level: Level): Promise<Uint8Array | null> {
  const { engine } = pdf
  if (engine.FPDFPageObj_HasTransparency(object)) return null
  const info = scratch(engine, (m) => {
    const out = m.alloc(28)
    if (!engine.FPDFImageObj_GetImageMetadata(object, page, out)) return null
    const [width, height, , , bits, colorspace] = engine.pdfium.HEAP32.subarray(out >> 2, (out >> 2) + 6)
    return { width, height, bits, colorspace }
  })
  if (!info || !SAFE_COLORS.includes(info.colorspace) || (info.bits !== 8 && info.bits !== 24)) return null
  const size = target(info, shown, levels[level].dpi)
  if (!size) return null
  // a mask shows only in the rendered image: JPG would lose it
  const rendered = takePixels(engine, engine.FPDFImageObj_GetRenderedBitmap(pdf.handle, page, object))
  if (!rendered || rendered.data.some((v, i) => i % 4 === 3 && v < 255)) return null
  const pixels = takePixels(engine, engine.FPDFImageObj_GetBitmap(object))
  if (!pixels) return null
  const full = new OffscreenCanvas(pixels.width, pixels.height)
  full.getContext('2d')!.putImageData(new ImageData(pixels.data, pixels.width, pixels.height), 0, 0)
  const canvas = new OffscreenCanvas(size.width, size.height)
  const context = canvas.getContext('2d')!
  context.imageSmoothingQuality = 'high'
  context.drawImage(full, 0, 0, size.width, size.height)
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: levels[level].quality / 100 })
  return new Uint8Array(await blob.arrayBuffer())
}

const hash = async (bytes: Uint8Array<ArrayBuffer>) => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).join()

/** Size in points at which the image is drawn. */
function shownSize(pdf: PdfFile, object: number) {
  return scratch(pdf.engine, (m) => {
    const out = m.alloc(24)
    pdf.engine.FPDFPageObj_GetMatrix(object, out)
    const [a, b, c, d] = pdf.engine.pdfium.HEAPF32.subarray(out >> 2, (out >> 2) + 4)
    return { width: Math.hypot(a, b), height: Math.hypot(c, d) }
  })
}

async function shrink(pdf: PdfFile, level: Level) {
  const { engine } = pdf
  // shortcut: images inside forms are left as they are; walk them too if real files keep their weight there
  // first pass: the largest size each image is shown at
  const shown = new Map<string, { width: number; height: number }>()
  const keys: string[][] = []
  for (let i = 0; i < pdf.pageCount; i++) {
    const found = pdf.page(i, (page) => imageObjects(engine, page).map((object) => ({ raw: rawImage(engine, object), size: shownSize(pdf, object) })))
    keys.push([])
    for (const { raw, size } of found) {
      const key = await hash(raw)
      keys[i].push(key)
      const max = shown.get(key)
      shown.set(key, { width: Math.max(size.width, max?.width ?? 0), height: Math.max(size.height, max?.height ?? 0) })
    }
  }
  const made = new Map<string, Uint8Array | null>()
  for (let i = 0; i < pdf.pageCount; i++) {
    const page = engine.FPDF_LoadPage(pdf.handle, i)
    try {
      let changed = false
      for (const [n, object] of imageObjects(engine, page).entries()) {
        const key = keys[i][n]
        if (!made.has(key)) {
          const jpg = await smaller(pdf, page, object, shown.get(key)!, level)
          made.set(key, jpg && jpg.length < rawImage(engine, object).length ? jpg : null)
        }
        const jpg = made.get(key)
        if (!jpg) continue
        scratch(engine, (m) => {
          const matrix = m.alloc(24)
          engine.FPDFPageObj_GetMatrix(object, matrix)
          if (!engine.EPDFImageObj_SetJpeg(0, 0, object, m.bytes(jpg), jpg.length)) return
          engine.FPDFPageObj_SetMatrix(object, matrix)
          changed = true
        })
      }
      if (changed) engine.FPDFPage_GenerateContent(page)
    } finally {
      engine.FPDF_ClosePage(page)
    }
  }
}

const process: ProcessFn<Options> = (files, { level }, onProgress) =>
  eachFile(files, onProgress, async (file): Promise<OutputFile> => {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const pdf = await PdfFile.open(bytes).catch((error) => {
      error.file = file.name
      throw error
    })
    try {
      await shrink(pdf, level)
      const saved = pdf.save()
      // pdf-lib can't read every file (owner-only encryption): then the copies stay
      const out = await mergeCopies(saved).catch((error) => (console.error(error), saved))
      const name = renameTo(file.name, 'pdf')
      return out.length < bytes.length
        ? { name, blob: new Blob([out], { type: 'application/pdf' }) }
        : { name, blob: file.slice(0, file.size, 'application/pdf'), note: 'nothingToShrink' }
    } finally {
      pdf.close()
    }
  })
export default process
