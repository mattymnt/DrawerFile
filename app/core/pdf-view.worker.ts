import { formFields, PdfFile, takePixels } from './pdfium'
import type { ViewRequest, ViewResponse } from './pdf-view'
import { ToolError } from './types'

const WITH_ANNOTATIONS = 1
let pdf: PdfFile

async function render(index: number, scale: number) {
  const { engine } = pdf
  const size = pdf.pageSize(index)
  const width = Math.max(1, Math.round(size.width * scale))
  const height = Math.max(1, Math.round(size.height * scale))
  const pixels = pdf.page(index, (page) => {
    const bitmap = engine.FPDFBitmap_Create(width, height, 1)
    if (!bitmap) throw new ToolError('too-large')
    engine.FPDFBitmap_FillRect(bitmap, 0, 0, width, height, 0xffffffff)
    engine.FPDF_RenderPageBitmap(bitmap, page, 0, 0, width, height, 0, WITH_ANNOTATIONS)
    return takePixels(engine, bitmap)!
  })
  return createImageBitmap(new ImageData(pixels.data, width, height))
}

self.onmessage = async ({ data }: MessageEvent<ViewRequest>) => {
  const send = (message: ViewResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer })
  try {
    if (data.type === 'open') {
      pdf = await PdfFile.open(new Uint8Array(await data.file.arrayBuffer()))
      const sizes = Array.from({ length: pdf.pageCount }, (_, i) => pdf.pageSize(i))
      send({ id: data.id, sizes, signatures: pdf.engine.FPDF_GetSignatureCount(pdf.handle), locked: !!pdf.engine.EPDF_IsEncrypted(pdf.handle), form: pdf.engine.FPDF_GetFormType(pdf.handle) > 0 })
    } else if (data.type === 'fields') {
      send({ id: data.id, fields: formFields(pdf, data.index) })
    } else {
      const bitmap = await render(data.index, data.scale)
      send({ id: data.id, bitmap }, [bitmap])
    }
  } catch (error) {
    console.error(error)
    send({ id: data.id, error: error instanceof ToolError ? error.code : 'unknown' })
  }
}
