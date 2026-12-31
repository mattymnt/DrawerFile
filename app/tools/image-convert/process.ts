import { renameTo } from '../../core/download'
import { eachFile } from '../../core/each-file'
import { decodeImage, encodeImage, isAnimated } from '../../core/image'
import type { ProcessFn } from '../../core/types'
import type { Options } from './Tool'

const process: ProcessFn<Options> = (files, { format, quality }, onProgress) =>
  eachFile(files, onProgress, async (file) => ({
    name: renameTo(file.name, format),
    blob: await encodeImage(await decodeImage(file), format, quality),
    note: (await isAnimated(file)) ? 'firstFrame' : undefined,
  }))
export default process
