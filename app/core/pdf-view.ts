import { useEffect, useState } from 'react'
import type { Field } from './pdfium'
import { ToolError, type ErrorCode } from './types'

export type { Field }

type Size = { width: number; height: number }
export type ViewRequest = { id: number } & ({ type: 'open'; file: File } | { type: 'render'; index: number; scale: number } | { type: 'fields'; index: number })
export type ViewResponse = { id: number; sizes?: Size[]; signatures?: number; locked?: boolean; form?: boolean; fields?: Field[]; bitmap?: ImageBitmap; error?: ErrorCode }

/** Pages of one open PDF, drawn in its own worker: used by the interface, not by processing. */
export type PdfView = {
  pageCount: number
  sizes: Size[]
  /** digital signatures in the file */
  signatures: number
  /** it forbids changes */
  locked: boolean
  /** it has fields to fill in */
  form: boolean
  fields(index: number): Promise<Field[]>
  render(index: number, scale: number): Promise<ImageBitmap>
  close(): void
}

type Waiting = { resolve(r: ViewResponse): void; reject(e: Error): void }

function connect() {
  const worker = new Worker(new URL('./pdf-view.worker.ts', import.meta.url), { type: 'module' })
  const waiting = new Map<number, Waiting>()
  let last = 0
  worker.onmessage = ({ data }: MessageEvent<ViewResponse>) => {
    const job = waiting.get(data.id)
    waiting.delete(data.id)
    if (data.error) job?.reject(new ToolError(data.error))
    else job?.resolve(data)
  }
  worker.onerror = () => waiting.forEach((job) => job.reject(new ToolError('unknown')))
  return {
    ask: (request: { type: 'open'; file: File } | { type: 'render'; index: number; scale: number } | { type: 'fields'; index: number }) =>
      new Promise<ViewResponse>((resolve, reject) => {
        waiting.set(++last, { resolve, reject })
        worker.postMessage({ ...request, id: last })
      }),
    close: () => worker.terminate(),
  }
}

function open(file: File) {
  const { ask, close } = connect()
  const view = ask({ type: 'open', file }).then<PdfView>(({ sizes, signatures, locked, form }) => ({
    pageCount: sizes!.length,
    sizes: sizes!,
    signatures: signatures!,
    locked: locked!,
    form: form!,
    fields: (index) => ask({ type: 'fields', index }).then((r) => r.fields!),
    render: (index, scale) => ask({ type: 'render', index, scale }).then((r) => r.bitmap!),
    close,
  }), (error) => {
    close()
    throw error
  })
  return { view, close }
}
export const openView = (file: File): Promise<PdfView> => open(file).view

export function usePdfView(file: File): { view?: PdfView; error?: ErrorCode } {
  const [state, setState] = useState<{ file?: File; view?: PdfView; error?: ErrorCode }>({})
  useEffect(() => {
    let gone = false
    const { view, close } = open(file)
    view.then(
      (view) => gone || setState({ file, view }),
      (error) => gone || setState({ file, error: error instanceof ToolError ? error.code : 'unknown' }),
    )
    return () => {
      gone = true
      close()
    }
  }, [file])
  return state.file === file ? state : {}
}
