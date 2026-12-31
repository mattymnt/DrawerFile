import { renameTo } from '../../core/download'
import { imageObjects, PdfFile, rawImage, scratch, takePixels } from '../../core/pdfium'
import { ToolError, type OutputFile, type ProcessFn } from '../../core/types'

const SMALL = 16 // pixels: smaller ones are rules, dots and backgrounds

function pixelSize(pdf: PdfFile, object: number) {
  return scratch(pdf.engine, (m) => {
    const out = m.alloc(8)
    pdf.engine.FPDFImageObj_GetImagePixelSize(object, out, out + 4)
    const [width, height] = pdf.engine.pdfium.HEAP32.subarray(out >> 2, (out >> 2) + 2)
    return { width, height }
  })
}

const isJpeg = (pdf: PdfFile, object: number) => pdf.engine.FPDFImageObj_GetImageFilterCount(object) === 1 && scratch(pdf.engine, (m) => {
  const out = m.alloc(32)
  pdf.engine.FPDFImageObj_GetImageFilter(object, 0, out, 32)
  return pdf.engine.pdfium.UTF8ToString(out) === 'DCTDecode'
})

async function read(pdf: PdfFile, page: number, object: number): Promise<Blob | null> {
  const { width, height } = pixelSize(pdf, object)
  if (width < SMALL || height < SMALL) return null
  // rendered at the matrix size: give it its own pixels, not the size on the page (the file is not saved)
  pdf.engine.FPDFImageObj_SetMatrix(object, width, 0, 0, height, 0, 0)
  const pixels = takePixels(pdf.engine, pdf.engine.FPDFImageObj_GetRenderedBitmap(pdf.handle, page, object))
  if (!pixels) return null
  const masked = pixels.data.some((v, i) => i % 4 === 3 && v < 255)
  if (!masked && isJpeg(pdf, object)) return new Blob([rawImage(pdf.engine, object)], { type: 'image/jpeg' })
  const canvas = new OffscreenCanvas(pixels.width, pixels.height)
  canvas.getContext('2d')!.putImageData(new ImageData(pixels.data, pixels.width, pixels.height), 0, 0)
  return canvas.convertToBlob({ type: 'image/png' })
}

const process: ProcessFn<unknown> = async ([file], _options, onProgress) => {
  const pdf = await PdfFile.open(new Uint8Array(await file.arrayBuffer()))
  try {
    const seen = new Set<string>()
    const out: OutputFile[] = []
    for (let i = 0; i < pdf.pageCount; i++) {
      onProgress({ stage: 'processing', ratio: i / pdf.pageCount })
      const page = pdf.engine.FPDF_LoadPage(pdf.handle, i)
      try {
        for (const object of imageObjects(pdf.engine, page, true)) {
          const blob = await read(pdf, page, object)
          if (!blob) continue
          const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())).join()
          if (seen.has(digest)) continue
          seen.add(digest)
          const ext = blob.type === 'image/jpeg' ? 'jpg' : 'png'
          const name = renameTo(file.name, ext).replace(/\.\w+$/, `-${out.length + 1}.${ext}`)
          // several results from a single file: the starting size counts once
          out.push({ name, blob, from: out.length ? 0 : file.size })
        }
      } finally {
        pdf.engine.FPDF_ClosePage(page)
      }
    }
    if (!out.length) throw new ToolError('no-images')
    return out
  } finally {
    pdf.close()
  }
}
export default process
