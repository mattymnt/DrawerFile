import { init, type WrappedPdfiumModule } from '@embedpdf/pdfium'
import wasmUrl from '@embedpdf/pdfium/pdfium.wasm?url'
import { ToolError } from './types'

export type Rect = { x: number; y: number; w: number; h: number }
type Box = { l: number; b: number; r: number; t: number }

let loading: Promise<WrappedPdfiumModule> | undefined

/** Tests pass the bytes; the site uses the published address. */
export function loadEngine(wasm?: ArrayBuffer): Promise<WrappedPdfiumModule> {
  return (loading ??= (async () => {
    const wasmBinary = wasm ?? (await (await fetch(wasmUrl)).arrayBuffer())
    const engine = await init({ wasmBinary })
    engine.PDFiumExt_Init()
    return engine
  })().catch((error) => {
    loading = undefined // the next try downloads again
    console.error(error)
    throw new ToolError('download')
  }))
}

/** Memory for one block of calls, always freed. */
export function scratch<T>(engine: WrappedPdfiumModule, work: (m: { bytes(b: Uint8Array): number; utf16(s: string): number; alloc(n: number): number }) => T): T {
  const { wasmExports } = engine.pdfium
  const used: number[] = []
  // HEAPU8 is read again after every malloc: growing the memory replaces it
  const take = (size: number) => {
    const at = wasmExports.malloc(size || 1)
    if (!at) throw new ToolError('too-large')
    used.push(at)
    return at
  }
  try {
    return work({
      bytes(b) {
        const at = take(b.length)
        engine.pdfium.HEAPU8.set(b, at)
        return at
      },
      utf16(s) {
        const at = take((s.length + 1) * 2)
        engine.pdfium.stringToUTF16(s, at, (s.length + 1) * 2)
        return at
      },
      alloc(n) {
        const at = take(n)
        engine.pdfium.HEAPU8.fill(0, at, at + n)
        return at
      },
    })
  } finally {
    used.forEach((at) => wasmExports.free(at))
  }
}

const PASSWORD_ERROR = 4 // FPDF_ERR_PASSWORD
// page to device uses whole numbers: coordinates are computed in hundredths of a point
const FINE = 100

export class PdfFile {
  private constructor(readonly engine: WrappedPdfiumModule, readonly handle: number, private data: number) {}

  static async open(bytes: Uint8Array, password = ''): Promise<PdfFile> {
    const engine = await loadEngine()
    const data = engine.pdfium.wasmExports.malloc(bytes.length || 1) // the document reads it until it is closed
    if (!data) throw new ToolError('too-large')
    engine.pdfium.HEAPU8.set(bytes, data)
    const handle = engine.FPDF_LoadMemDocument(data, bytes.length, password)
    if (handle) return new PdfFile(engine, handle, data)
    const code = engine.FPDF_GetLastError()
    engine.pdfium.wasmExports.free(data)
    throw new ToolError(code !== PASSWORD_ERROR ? 'unreadable' : password ? 'password-wrong' : 'encrypted')
  }

  get pageCount(): number {
    return this.engine.FPDF_GetPageCount(this.handle)
  }

  /** Opens and always closes the page. */
  page<T>(index: number, work: (page: number) => T): T {
    const page = this.engine.FPDF_LoadPage(this.handle, index)
    if (!page) throw new ToolError('unreadable')
    try {
      return work(page)
    } finally {
      this.engine.FPDF_ClosePage(page)
    }
  }

  /** Points, as displayed: rotation included. */
  pageSize(index: number): { width: number; height: number } {
    return scratch(this.engine, (m) => {
      const size = m.alloc(8)
      if (!this.engine.FPDF_GetPageSizeByIndexF(this.handle, index, size)) throw new ToolError('unreadable')
      const [width, height] = this.engine.pdfium.HEAPF32.subarray(size >> 2, (size >> 2) + 2)
      return { width, height }
    })
  }

  toDisplay(index: number, pdf: Box): Rect {
    const { width, height } = this.pageSize(index)
    return this.page(index, (page) => scratch(this.engine, (m) => {
      const out = m.alloc(8)
      const corner = (x: number, y: number) => {
        this.engine.FPDF_PageToDevice(page, 0, 0, Math.round(width * FINE), Math.round(height * FINE), 0, x, y, out, out + 4)
        return [this.engine.pdfium.HEAP32[out >> 2] / FINE, this.engine.pdfium.HEAP32[(out >> 2) + 1] / FINE]
      }
      const [x1, y1] = corner(pdf.l, pdf.b)
      const [x2, y2] = corner(pdf.r, pdf.t)
      return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }
    }))
  }

  toPdf(index: number, rect: Rect): Box {
    const { width, height } = this.pageSize(index)
    return this.page(index, (page) => scratch(this.engine, (m) => {
      const out = m.alloc(16)
      const corner = (x: number, y: number) => {
        this.engine.FPDF_DeviceToPage(page, 0, 0, Math.round(width * FINE), Math.round(height * FINE), 0, Math.round(x * FINE), Math.round(y * FINE), out, out + 8)
        return [this.engine.pdfium.HEAPF64[out >> 3], this.engine.pdfium.HEAPF64[(out >> 3) + 1]]
      }
      const [x1, y1] = corner(rect.x, rect.y)
      const [x2, y2] = corner(rect.x + rect.w, rect.y + rect.h)
      return { l: Math.min(x1, x2), b: Math.min(y1, y2), r: Math.max(x1, x2), t: Math.max(y1, y2) }
    }))
  }

  /** Complete rewrite, never incremental. */
  save(): Uint8Array<ArrayBuffer> {
    const { engine } = this
    const writer = engine.PDFiumExt_OpenFileWriter()
    try {
      if (!engine.PDFiumExt_SaveAsCopy(this.handle, writer)) throw new ToolError('unknown')
      const size = engine.PDFiumExt_GetFileWriterSize(writer)
      return scratch(engine, (m) => {
        const to = m.alloc(size)
        engine.PDFiumExt_GetFileWriterData(writer, to, size)
        return engine.pdfium.HEAPU8.slice(to, to + size) as Uint8Array<ArrayBuffer>
      })
    } finally {
      engine.PDFiumExt_CloseFileWriter(writer)
    }
  }

  close(): void {
    this.engine.FPDF_CloseDocument(this.handle)
    this.engine.pdfium.wasmExports.free(this.data)
  }
}

const IMAGE_OBJECT = 3 // FPDF_PAGEOBJ_IMAGE
const FORM_OBJECT = 5 // FPDF_PAGEOBJ_FORM

/** Image objects of an open page; `nested` also looks inside forms. */
export function imageObjects(engine: WrappedPdfiumModule, page: number, nested = false): number[] {
  const found: number[] = []
  const look = (object: number) => {
    const type = engine.FPDFPageObj_GetType(object)
    if (type === IMAGE_OBJECT) found.push(object)
    else if (nested && type === FORM_OBJECT) {
      for (let i = 0; i < engine.FPDFFormObj_CountObjects(object); i++) look(engine.FPDFFormObj_GetObject(object, i))
    }
  }
  for (let i = 0; i < engine.FPDFPage_CountObjects(page); i++) look(engine.FPDFPage_GetObject(page, i))
  return found
}

/** The bytes of an image as stored in the file, filters still applied. */
export function rawImage(engine: WrappedPdfiumModule, object: number): Uint8Array<ArrayBuffer> {
  const size = engine.FPDFImageObj_GetImageDataRaw(object, 0, 0)
  return scratch(engine, (m) => {
    const to = m.alloc(size)
    engine.FPDFImageObj_GetImageDataRaw(object, to, size)
    return engine.pdfium.HEAPU8.slice(to, to + size) as Uint8Array<ArrayBuffer>
  })
}

/** RGBA pixels of a PDFium bitmap, which is destroyed. Null if there is no bitmap. */
export function takePixels(engine: WrappedPdfiumModule, bitmap: number) {
  if (!bitmap) return null
  try {
    const width = engine.FPDFBitmap_GetWidth(bitmap)
    const height = engine.FPDFBitmap_GetHeight(bitmap)
    const stride = engine.FPDFBitmap_GetStride(bitmap)
    const format = engine.FPDFBitmap_GetFormat(bitmap) // 1 gray, 2 BGR, 3 BGRx, 4 BGRA
    const from = engine.FPDFBitmap_GetBuffer(bitmap)
    const heap = engine.pdfium.HEAPU8
    const step = [0, 1, 3, 4, 4][format]
    if (!step || !width || !height) return null
    const data = new Uint8ClampedArray(width * height * 4)
    for (let y = 0; y < height; y++) {
      let at = from + y * stride
      for (let x = 0, i = y * width * 4; x < width; x++, i += 4, at += step) {
        data[i] = heap[at + (step === 1 ? 0 : 2)]
        data[i + 1] = heap[at + (step === 1 ? 0 : 1)]
        data[i + 2] = heap[at]
        data[i + 3] = format === 4 ? heap[at + 3] : 255
      }
    }
    return { data, width, height }
  } finally {
    engine.FPDFBitmap_Destroy(bitmap)
  }
}

export type Field = { annotation: number; name: string; kind: 'text' | 'multiline' | 'checkbox' | 'radio' | 'select'; rect: Rect; value: string | boolean; options?: string[]; readOnly: boolean
  /** the tooltip of the file, a better name for people */
  label?: string
  /** checkboxes and radios: what ticking this one means */
  on?: string
  maxLength?: number }

const KINDS: Record<number, Field['kind']> = { 2: 'checkbox', 3: 'radio', 4: 'select', 5: 'select', 6: 'text' }
const READ_ONLY = 1
const MULTILINE = 1 << 12
const NOT_SHOWN = 2 | 32 // annotation flags Hidden and NoView

/** Runs with the form environment that PDFium needs to read and write fields. */
export function withForm<T>(pdf: PdfFile, work: (form: number) => T): T {
  const { engine } = pdf
  const info = engine.PDFiumExt_OpenFormFillInfo()
  const form = engine.PDFiumExt_InitFormFillEnvironment(pdf.handle, info)
  try {
    return work(form)
  } finally {
    engine.PDFiumExt_ExitFormFillEnvironment(form)
    engine.PDFiumExt_CloseFormFillInfo(info)
  }
}

/** A UTF-16 string that PDFium writes into a buffer, sizes in bytes. */
export function readText(engine: WrappedPdfiumModule, call: (buffer: number, size: number) => number): string {
  const size = call(0, 0)
  if (size <= 2) return ''
  return scratch(engine, (m) => {
    const to = m.alloc(size)
    call(to, size)
    return engine.pdfium.UTF16ToString(to)
  })
}

/** shortcut: only a limit written on the widget itself (PDFium can't reach the field above it); saving still applies it. */
function maxLength(engine: WrappedPdfiumModule, annot: number): number | undefined {
  return scratch(engine, (m) => {
    const out = m.alloc(4)
    return engine.FPDFAnnot_GetNumberValue(annot, 'MaxLen', out) ? engine.pdfium.HEAPF32[out >> 2] : undefined
  })
}

/** The fields of a page, in the order of the file; buttons that only run actions and signatures are left out. */
export function formFields(pdf: PdfFile, index: number): Field[] {
  const { engine } = pdf
  return withForm(pdf, (form) => {
    const found: (Omit<Field, 'rect'> & { box: Box })[] = []
    pdf.page(index, (page) => {
      for (let i = 0; i < engine.FPDFPage_GetAnnotCount(page); i++) {
        const annot = engine.FPDFPage_GetAnnot(page, i)
        let kind = KINDS[engine.FPDFAnnot_GetFormFieldType(form, annot)]
        if (kind && !(engine.FPDFAnnot_GetFlags(annot) & NOT_SHOWN)) {
          const flags = engine.FPDFAnnot_GetFormFieldFlags(form, annot)
          if (kind === 'text' && flags & MULTILINE) kind = 'multiline'
          const box = scratch(engine, (m) => {
            const out = m.alloc(16)
            engine.FPDFAnnot_GetRect(annot, out)
            const [l, t, r, b] = engine.pdfium.HEAPF32.subarray(out >> 2, (out >> 2) + 4)
            return { l, t, r, b }
          })
          const toggle = kind === 'checkbox' || kind === 'radio'
          const options = kind === 'select' ? Array.from({ length: engine.FPDFAnnot_GetOptionCount(form, annot) }, (_, o) => readText(engine, (to, size) => engine.FPDFAnnot_GetOptionLabel(form, annot, o, to, size))) : undefined
          found.push({
            annotation: i,
            kind,
            box,
            name: readText(engine, (to, size) => engine.FPDFAnnot_GetFormFieldName(form, annot, to, size)),
            label: readText(engine, (to, size) => engine.FPDFAnnot_GetFormFieldAlternateName(form, annot, to, size)) || undefined,
            // the widget's state as drawn: IsChecked says no on files just filled in
            value: toggle
              ? !['', 'Off'].includes(readText(engine, (to, size) => engine.FPDFAnnot_GetStringValue(annot, 'AS', to, size)))
              // a list keeps a code in the file: what is chosen is shown by its label
              : options?.find((_, o) => engine.FPDFAnnot_IsOptionSelected(form, annot, o)) ?? readText(engine, (to, size) => engine.FPDFAnnot_GetFormFieldValue(form, annot, to, size)),
            on: toggle ? readText(engine, (to, size) => engine.EPDFAnnot_GetButtonExportValue(annot, to, size)) : undefined,
            maxLength: maxLength(engine, annot),
            options,
            readOnly: !!(flags & READ_ONLY),
          })
        }
        engine.FPDFPage_CloseAnnot(annot)
      }
    })
    return found.map(({ box, ...field }) => ({ ...field, rect: pdf.toDisplay(index, box) }))
  })
}
