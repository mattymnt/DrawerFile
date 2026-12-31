import { eachFile } from '../../core/each-file'
import { decodeImage, encodeImage, isAnimated, sniffImage } from '../../core/image'
import { ToolError, type ProcessFn } from '../../core/types'
import type { Options } from './Tool'

const process: ProcessFn<Options> = (files, { quality }, onProgress) =>
  eachFile(files, onProgress, async (file) => {
    const format = await sniffImage(file)
    // i PNG animati passano: oxipng conserva i fotogrammi
    if (format !== 'png' && (await isAnimated(file))) throw new ToolError('animated')
    const image = await decodeImage(file) // anche per i PNG: scarta file rotti e troppo grandi
    let blob: Blob
    if (format === 'png') {
      const { optimise } = await import('@jsquash/oxipng')
      blob = new Blob([await optimise(await file.arrayBuffer(), { level: 3 })], { type: 'image/png' })
    } else {
      blob = await encodeImage(image, format, quality)
    }
    return blob.size >= file.size ? { name: file.name, blob: file, note: 'alreadyOptimized' } : { name: file.name, blob }
  })
export default process
