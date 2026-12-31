import { ToolError, type FileResult, type OnProgress, type OutputFile } from './types'

/** Elabora i file uno alla volta. Quelli che falliscono restano segnati al loro posto; se falliscono tutti, errore. */
export async function eachFile(files: File[], onProgress: OnProgress, work: (file: File) => Promise<OutputFile>): Promise<FileResult[]> {
  const out: FileResult[] = []
  for (const [i, file] of files.entries()) {
    onProgress({ stage: 'processing', ratio: files.length > 1 ? i / files.length : null })
    try {
      out.push(await work(file))
    } catch (error) {
      if (!(error instanceof ToolError)) console.error(error)
      out.push({ name: file.name, error: error instanceof ToolError ? error.code : 'unknown' })
    }
  }
  const [first] = out
  if (first && 'error' in first && out.every((r) => 'error' in r)) throw new ToolError(first.error, first.name)
  return out
}
