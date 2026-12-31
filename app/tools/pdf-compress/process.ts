import { renameTo } from '../../core/download'
import { eachFile } from '../../core/each-file'
import { imageObjects, PdfFile, rawImage, scratch, takePixels } from '../../core/pdfium'
import type { OutputFile, ProcessFn } from '../../core/types'
import { hash, pictures, replace } from './images'
import { levels, target, type Level } from './plan'
import type { Options } from './Tool'

type Size = { width: number; height: number }
type Seen = { page: number; object: number; shown: Size }

/** Size in points at which the image is drawn. */
function shownSize(pdf: PdfFile, object: number) {
  return scratch(pdf.engine, (m) => {
    const out = m.alloc(24)
    pdf.engine.FPDFPageObj_GetMatrix(object, out)
    const [a, b, c, d] = pdf.engine.pdfium.HEAPF32.subarray(out >> 2, (out >> 2) + 4)
    return { width: Math.hypot(a, b), height: Math.hypot(c, d) }
  })
}

/** By content: where each picture is drawn on a page, and the largest size it has there. */
async function drawn(pdf: PdfFile) {
  const { engine } = pdf
  const seen = new Map<string, Seen>()
  const inForms = new Set<string>()
  for (let i = 0; i < pdf.pageCount; i++) {
    const found = pdf.page(i, (page) => {
      const top = imageObjects(engine, page)
      return imageObjects(engine, page, true).map((object) => ({ raw: rawImage(engine, object), shown: top.includes(object) ? shownSize(pdf, object) : null, object: top.indexOf(object) }))
    })
    for (const { raw, shown, object } of found) {
      const id = await hash(raw)
      // shortcut: inside forms the drawn size is unknown, so these stay; compose the matrices if real files keep their weight there
      if (!shown) inForms.add(id)
      else {
        const before = seen.get(id)
        seen.set(id, { page: i, object, shown: { width: Math.max(shown.width, before?.shown.width ?? 0), height: Math.max(shown.height, before?.shown.height ?? 0) } })
      }
    }
  }
  for (const id of inForms) seen.delete(id)
  return seen
}

async function jpeg(pdf: PdfFile, { page, object }: Seen, size: Size, quality: number): Promise<Uint8Array | null> {
  const pixels = pdf.page(page, (handle) => takePixels(pdf.engine, pdf.engine.FPDFImageObj_GetBitmap(imageObjects(pdf.engine, handle)[object])))
  if (!pixels) return null
  const full = new OffscreenCanvas(pixels.width, pixels.height)
  full.getContext('2d')!.putImageData(new ImageData(pixels.data, pixels.width, pixels.height), 0, 0)
  const canvas = new OffscreenCanvas(size.width, size.height)
  const context = canvas.getContext('2d')!
  context.imageSmoothingQuality = 'high'
  context.drawImage(full, 0, 0, size.width, size.height)
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: quality / 100 })
  return new Uint8Array(await blob.arrayBuffer())
}

/** The lighter file, or null if no image could be shrunk. */
async function shrink(pdf: PdfFile, level: Level) {
  const where = await drawn(pdf)
  // a rewrite by PDFium first: pdf-lib then reads a clean file
  const { doc, found } = await pictures(pdf.save())
  const made = new Map<string, { jpg: Uint8Array; size: Size } | null>()
  let changed = false
  for (const picture of found) {
    const seen = where.get(picture.hash)
    if (!seen) continue
    if (!made.has(picture.hash)) {
      const size = target(picture, seen.shown, levels[level].dpi)
      const jpg = size && (await jpeg(pdf, seen, size, levels[level].quality))
      made.set(picture.hash, jpg && jpg.length < picture.image.contents.length ? { jpg, size: size! } : null)
    }
    const next = made.get(picture.hash)
    if (!next) continue
    replace(doc, picture, next.jpg, next.size)
    changed = true
  }
  return changed ? ((await doc.save({ updateFieldAppearances: false })) as Uint8Array<ArrayBuffer>) : null
}

const process: ProcessFn<Options> = (files, { level }, onProgress) =>
  eachFile(files, onProgress, async (file): Promise<OutputFile> => {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const pdf = await PdfFile.open(bytes).catch((error) => {
      error.file = file.name
      throw error
    })
    const name = renameTo(file.name, 'pdf')
    const kept = (note: 'nothingToShrink' | 'protectedKept') => ({ name, blob: file.slice(0, file.size, 'application/pdf'), note })
    try {
      // pdf-lib can't read encrypted files, and decrypting would drop the protection
      if (pdf.engine.EPDF_IsEncrypted(pdf.handle)) return kept('protectedKept')
      const out = await shrink(pdf, level)
      return out && out.length < bytes.length ? { name, blob: new Blob([out], { type: 'application/pdf' }) } : kept('nothingToShrink')
    } finally {
      pdf.close()
    }
  })
export default process
