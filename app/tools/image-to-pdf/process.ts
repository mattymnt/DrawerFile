import { PDFDocument } from 'pdf-lib'
import { renameTo } from '../../core/download'
import { eachFile } from '../../core/each-file'
import { decodeImage, encodeImage, isAnimated, isHeic, sniffImage } from '../../core/image'
import type { Note, ProcessFn } from '../../core/types'
import { layout } from './layout'
import type { Options } from './Tool'

const margins = { none: 0, small: 28.35, large: 56.7 } // 0, 1 and 2 cm

const process: ProcessFn<Options> = async (files, { size, margin }, onProgress) => {
  const doc = await PDFDocument.create()
  let note: Note | undefined
  let from = 0
  const results = await eachFile(files, onProgress, async (file) => {
    // always re-encoded: so orientation is right and GPS and other metadata don't get into the PDF
    const png = !(await isHeic(file)) && (await sniffImage(file)) === 'png'
    const image = await decodeImage(file)
    const bytes = await (await encodeImage(image, png ? 'png' : 'jpg', 90)).arrayBuffer()
    const embedded = await (png ? doc.embedPng(bytes) : doc.embedJpg(bytes))
    const at = layout(image.width, image.height, size, margins[margin])
    doc.addPage(at.page).drawImage(embedded, at.image)
    if (await isAnimated(file)) note = 'firstFrame'
    from += file.size
    return { name: file.name, blob: new Blob() }
  })
  onProgress({ stage: 'saving', ratio: null })
  const blob = new Blob([(await doc.save()) as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })
  // a single PDF, plus the skipped files
  return [{ name: renameTo(files[results.findIndex((r) => !('error' in r))].name, 'pdf'), blob, note, from }, ...results.filter((r) => 'error' in r)]
}
export default process
