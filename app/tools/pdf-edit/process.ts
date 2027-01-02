import { renameTo } from '../../core/download'
import { ToolError, type ProcessFn } from '../../core/types'
import { applyEdits } from './apply'
import type { Options } from './edits'

async function loadFont(name: string) {
  const response = await fetch(`/pdf-fonts/${name}`).catch(() => null)
  if (!response?.ok) throw new ToolError('download')
  return new Uint8Array(await response.arrayBuffer())
}

const process: ProcessFn<Options> = async ([file], options, onProgress) => {
  onProgress({ stage: 'processing', ratio: null })
  const out = await applyEdits(new Uint8Array(await file.arrayBuffer()), options, loadFont)
  return [{ name: renameTo(file.name, 'pdf'), blob: new Blob([out as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }) }]
}
export default process
