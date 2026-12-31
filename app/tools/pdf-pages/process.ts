import { renameTo } from '../../core/download'
import { PdfFile, scratch } from '../../core/pdfium'
import type { ProcessFn } from '../../core/types'
import type { Options } from './order'

const process: ProcessFn<Options> = async ([file], { pages }, onProgress) => {
  onProgress({ stage: 'processing', ratio: null })
  const pdf = await PdfFile.open(new Uint8Array(await file.arrayBuffer()))
  try {
    const { engine, handle } = pdf
    if (pages) {
      for (const { source, turns } of pages) {
        if (turns) pdf.page(source, (page) => engine.FPDFPage_SetRotation(page, (engine.FPDFPage_GetRotation(page) + turns) % 4))
      }
      const kept = new Set(pages.map((p) => p.source))
      for (let i = pdf.pageCount - 1; i >= 0; i--) if (!kept.has(i)) engine.FPDFPage_Delete(handle, i)
      // moving, not copying: bookmarks and links stay attached to their pages
      const now = [...kept].sort((a, b) => a - b)
      scratch(engine, (m) => {
        const order = new Int32Array(pages.map((p) => now.indexOf(p.source)))
        if (!engine.FPDF_MovePages(handle, m.bytes(new Uint8Array(order.buffer)), order.length, 0)) throw new Error('Pages not moved')
      })
    }
    return [{ name: renameTo(file.name, 'pdf'), blob: new Blob([pdf.save()], { type: 'application/pdf' }) }]
  } finally {
    pdf.close()
  }
}
export default process
