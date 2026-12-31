import { getDocument, GlobalWorkerOptions, version } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { renameTo } from '../../core/download'
import { checkSize } from '../../core/image'
import { ToolError, type ProcessFn } from '../../core/types'
import { parsePages } from './pages'
import type { Options } from './Tool'

const DPI = 150
// fonts, character maps and decoders: copied by scripts/postbuild.ts, in development taken from the package
const data = import.meta.env.DEV ? '/node_modules/pdfjs-dist/' : `/pdfjs-${version}/`

// pdf.js's own ones use the page, which a worker doesn't have
class CanvasFactory {
  create(width: number, height: number) {
    const canvas = new OffscreenCanvas(width, height)
    return { canvas, context: canvas.getContext('2d')! }
  }
  reset({ canvas }: { canvas: OffscreenCanvas }, width: number, height: number) {
    canvas.width = width
    canvas.height = height
  }
  destroy({ canvas }: { canvas: OffscreenCanvas }) {
    canvas.width = canvas.height = 0
  }
  getNoAlphaContext(canvas: OffscreenCanvas) {
    return canvas.getContext('2d', { alpha: false })!
  }
}
// shortcut: SVG filters (transfer curves, rare) are skipped: they don't exist in the worker
class FilterFactory {
  addFilter = () => 'none'
  addHCMFilter = () => 'none'
  addAlphaFilter = () => 'none'
  addLuminosityFilter = () => 'none'
  addKnockoutFilter = () => 'none'
  addHighlightHCMFilter = () => 'none'
  addSelectionHCMFilter = () => 'none'
  addSelectionFilter = () => 'none'
  createSelectionStyle = () => null
  destroy() {}
}

const process: ProcessFn<Options> = async ([file], { pages }, onProgress) => {
  onProgress({ stage: 'loading', ratio: null })
  GlobalWorkerOptions.workerPort ??= new Worker(new URL('pdfjs-dist/legacy/build/pdf.worker.mjs', import.meta.url), { type: 'module' })
  const doc = await getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    CanvasFactory,
    FilterFactory,
    ownerDocument: self as unknown as Document, // self.fonts is enough for fonts
    disableFontFace: false,
    useSystemFonts: true, // pdf.js's Liberation fonts are GPL: for Arial and similar the device's fonts are used
    useWorkerFetch: true, // without it, pdf.js looks at document.baseURI
    cMapUrl: `${data}cmaps/`,
    standardFontDataUrl: `${data}standard_fonts/`,
    wasmUrl: `${data}wasm/`,
    iccUrl: `${data}iccs/`,
  }).promise.catch((error: Error) => {
    console.error(error)
    throw new ToolError(error.name === 'PasswordException' ? 'encrypted' : 'unreadable', file.name)
  })
  const numbers = parsePages(pages, doc.numPages)
  const digits = String(doc.numPages).length
  const out = []
  for (const [i, number] of numbers.entries()) {
    onProgress({ stage: 'processing', ratio: i / numbers.length })
    const page = await doc.getPage(number)
    const viewport = page.getViewport({ scale: DPI / 72 })
    checkSize(viewport.width, viewport.height)
    const canvas = new OffscreenCanvas(Math.round(viewport.width), Math.round(viewport.height))
    await page.render({ canvas: canvas as unknown as HTMLCanvasElement, viewport, background: '#fff' }).promise
    const name = renameTo(file.name, 'jpg')
    out.push({
      name: doc.numPages > 1 ? name.replace(/\.jpg$/, `-${String(number).padStart(digits, '0')}.jpg`) : name,
      blob: await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 }),
      from: i ? 0 : file.size, // several results from a single file: the starting size counts once
    })
    page.cleanup()
  }
  return out
}
export default process
