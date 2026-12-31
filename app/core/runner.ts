import type { Request, Response } from './serve-worker'
import { tabId } from './storage'
import { ToolError, type FileResult, type OnProgress } from './types'

type Options = { onProgress: OnProgress; signal: AbortSignal }

export const runTool = (id: string, files: File[], options: unknown, opts: Options) =>
  runInWorker(new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), id, files, options, opts)

// One worker per operation: cancelling means terminating it, even if it is busy.
export function runInWorker(worker: Worker, id: string, files: File[], options: unknown, { onProgress, signal }: Options): Promise<FileResult[]> {
  return new Promise((resolve, reject) => {
    const finish = (settle: () => void) => {
      signal.removeEventListener('abort', abort)
      worker.terminate()
      settle()
    }
    const abort = () => finish(() => reject(new DOMException('Annullato', 'AbortError')))
    if (signal.aborted) return abort()
    signal.addEventListener('abort', abort)
    worker.onerror = () => finish(() => reject(new ToolError('unknown')))
    worker.onmessage = ({ data }: MessageEvent<Response>) => {
      if (data.type === 'progress') onProgress(data.progress)
      else if (data.type === 'done') finish(() => resolve(data.files))
      else finish(() => reject(new ToolError(data.code, data.file)))
    }
    worker.postMessage({ id, files, options, tab: tabId() } satisfies Request)
  })
}
