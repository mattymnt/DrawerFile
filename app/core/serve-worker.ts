import { ToolError, type ErrorCode, type OutputFile, type ProcessFn } from './types'

export type Request = { id: string; files: File[]; options: unknown }
export type Response =
  | { type: 'progress'; progress: Parameters<Parameters<ProcessFn<unknown>>[2]>[0] }
  | { type: 'done'; files: OutputFile[] }
  | { type: 'error'; code: ErrorCode; file?: string }

type Loaders = Record<string, () => Promise<ProcessFn<any>>>

export function serveTools(loaders: Loaders): void {
  const send = (message: Response) => self.postMessage(message)
  self.onmessage = async ({ data }: MessageEvent<Request>) => {
    try {
      const load = loaders[data.id]
      if (!load) throw new Error(`Tool sconosciuto: ${data.id}`)
      const process = await load()
      send({ type: 'done', files: await process(data.files, data.options, (progress) => send({ type: 'progress', progress })) })
    } catch (error) {
      console.error(error)
      send(error instanceof ToolError ? { type: 'error', code: error.code, file: error.file } : { type: 'error', code: 'unknown' })
    }
  }
}
