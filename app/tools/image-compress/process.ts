import { decodeImage, encodeImage, sniffImage } from '../../core/image'
import { ToolError, type ProcessFn } from '../../core/types'
import type { Options } from './Tool'

const process: ProcessFn<Options> = async (files, { quality }, onProgress) => {
  const out = []
  for (const [i, file] of files.entries()) {
    onProgress({ stage: 'processing', ratio: files.length > 1 ? i / files.length : null })
    const format = await sniffImage(file)
    const image = await decodeImage(file) // anche per i PNG: scarta file rotti e troppo grandi
    let blob: Blob
    if (format === 'png') {
      const { optimise } = await import('@jsquash/oxipng')
      blob = new Blob([await optimise(await file.arrayBuffer(), { level: 3 })], { type: 'image/png' })
    } else {
      blob = await encodeImage(image, format, quality)
    }
    if (blob.size >= file.size) out.push({ name: file.name, blob: file, note: 'alreadyOptimized' as const })
    else out.push({ name: file.name, blob })
  }
  return out
}
export default process
