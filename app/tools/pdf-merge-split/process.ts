import { PDFDocument } from 'pdf-lib'
import { renameTo } from '../../core/download'
import { eachFile } from '../../core/each-file'
import { ToolError, type ProcessFn } from '../../core/types'
import { parseRanges } from './ranges'
import type { Options } from './Tool'

// il messaggio e non instanceof: le classi di errore di pdf-lib perdono il tipo
const load = async (file: File) =>
  PDFDocument.load(await file.arrayBuffer()).catch((error) => {
    console.error(error)
    throw new ToolError(/is encrypted/.test(error.message) ? 'encrypted' : 'unreadable', file.name)
  })
const append = async (to: PDFDocument, from: PDFDocument, indices: number[]) => {
  for (const page of await to.copyPages(from, indices)) to.addPage(page)
}
const save = async (doc: PDFDocument) => new Blob([(await doc.save()) as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })

const process: ProcessFn<Options> = async (files, { ranges }, onProgress) => {
  if (files.length === 1) {
    const [file] = files
    onProgress({ stage: 'reading', ratio: null })
    const source = await load(file)
    const groups = parseRanges(ranges, source.getPageCount())
    const out = []
    for (const [i, pages] of groups.entries()) {
      onProgress({ stage: 'processing', ratio: i / groups.length })
      const part = await PDFDocument.create()
      await append(part, source, pages.map((n) => n - 1))
      const label = pages.length > 1 ? `${pages[0]}-${pages.at(-1)}` : `${pages[0]}`
      // più risultati da un solo file: il peso di partenza conta una volta
      out.push({ name: renameTo(file.name, 'pdf').replace(/\.pdf$/, `-${label}.pdf`), blob: await save(part), from: i ? 0 : file.size })
    }
    return out
  }
  const merged = await PDFDocument.create()
  let from = 0
  const results = await eachFile(files, onProgress, async (file) => {
    const source = await load(file)
    await append(merged, source, source.getPageIndices())
    from += file.size
    return { name: file.name, blob: new Blob() }
  })
  onProgress({ stage: 'saving', ratio: null })
  // un solo PDF, più i file saltati
  return [{ name: renameTo(files[results.findIndex((r) => !('error' in r))].name, 'pdf'), blob: await save(merged), from }, ...results.filter((r) => 'error' in r)]
}
export default process
