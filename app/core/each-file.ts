import { ToolError, type OnProgress, type OutputFile } from './types'

/** Elabora i file uno alla volta. Se uno fallisce, l'errore dice quale. */
export async function eachFile(files: File[], onProgress: OnProgress, work: (file: File) => Promise<OutputFile>): Promise<OutputFile[]> {
  const out: OutputFile[] = []
  for (const [i, file] of files.entries()) {
    onProgress({ stage: 'processing', ratio: files.length > 1 ? i / files.length : null })
    try {
      out.push(await work(file))
    } catch (error) {
      if (!(error instanceof ToolError)) console.error(error)
      throw new ToolError(error instanceof ToolError ? error.code : 'unknown', file.name)
    }
  }
  return out
}
