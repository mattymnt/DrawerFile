import { PDFDocument, PDFName } from 'pdf-lib'
import { renameTo } from '../../core/download'
import { PdfFile, scratch } from '../../core/pdfium'
import { ToolError, type ProcessFn } from '../../core/types'
import type { Options } from './order'

/** Writes on every page what it takes from the page tree: moving a page would lose it. */
async function ownAttributes(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  for (const { node } of doc.getPages()) {
    for (const name of ['Resources', 'MediaBox', 'CropBox', 'Rotate'].map((n) => PDFName.of(n))) {
      const value = node.getInheritableAttribute(name)
      if (value) node.set(name, value)
    }
  }
  return doc.save({ updateFieldAppearances: false })
}

const process: ProcessFn<Options> = async ([file], { pages }, onProgress) => {
  onProgress({ stage: 'processing', ratio: null })
  let pdf = await PdfFile.open(new Uint8Array(await file.arrayBuffer()))
  try {
    const reordered = pages?.some((p, i) => i > 0 && p.source < pages[i - 1].source)
    if (reordered) {
      // pdf-lib can't read encrypted files
      if (pdf.engine.EPDF_IsEncrypted(pdf.handle)) throw new ToolError('encrypted')
      const flat = await ownAttributes(pdf.save())
      pdf.close()
      pdf = await PdfFile.open(flat)
    }
    const { engine, handle } = pdf
    if (pages) {
      for (const { source, turns } of pages) {
        if (turns) pdf.page(source, (page) => engine.FPDFPage_SetRotation(page, (engine.FPDFPage_GetRotation(page) + turns) % 4))
      }
      const kept = new Set(pages.map((p) => p.source))
      for (let i = pdf.pageCount - 1; i >= 0; i--) if (!kept.has(i)) engine.FPDFPage_Delete(handle, i)
      // moving, not copying: bookmarks and links stay attached to their pages
      const now = [...kept].sort((a, b) => a - b)
      if (reordered) scratch(engine, (m) => {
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
