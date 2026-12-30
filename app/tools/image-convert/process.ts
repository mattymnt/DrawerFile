import { renameTo } from '../../core/download'
import { decodeImage, encodeImage } from '../../core/image'
import type { ProcessFn } from '../../core/types'
import type { Options } from './Tool'

const process: ProcessFn<Options> = async (files, { format, quality }, onProgress) => {
  const out = []
  for (const [i, file] of files.entries()) {
    onProgress({ stage: 'processing', ratio: files.length > 1 ? i / files.length : null })
    out.push({ name: renameTo(file.name, format), blob: await encodeImage(await decodeImage(file), format, quality) })
  }
  return out
}
export default process
