import { eachFile } from '../../core/each-file'
import { decodeImage, encodeImage, isAnimated, sniffImage } from '../../core/image'
import { ToolError, type ProcessFn } from '../../core/types'
import type { Options } from './Tool'

/** La qualità più alta che sta in `max` byte; se nessuna ci sta, il risultato a qualità minima. */
async function fit(encode: (quality: number) => Promise<Blob>, max: number): Promise<Blob> {
  let low = 1
  let high = 95
  let best: Blob | undefined
  let last!: Blob
  while (low <= high) {
    const quality = (low + high) >> 1
    last = await encode(quality)
    if (last.size <= max) [best, low] = [last, quality + 1]
    else high = quality - 1
  }
  return best ?? last
}

const process: ProcessFn<Options> = (files, { quality, maxKB }, onProgress) =>
  eachFile(files, onProgress, async (file) => {
    const format = await sniffImage(file)
    // i PNG animati passano: oxipng conserva i fotogrammi
    if (format !== 'png' && (await isAnimated(file))) throw new ToolError('animated')
    const image = await decodeImage(file) // anche per i PNG: scarta file rotti e troppo grandi
    const max = maxKB ? maxKB * 1000 : Infinity
    // ci sta già: l'originale è la qualità più alta possibile
    if (maxKB && file.size <= max) return { name: file.name, blob: file, note: 'alreadyOptimized' }
    let blob: Blob
    if (format === 'png') {
      const { optimise } = await import('@jsquash/oxipng')
      blob = new Blob([await optimise(await file.arrayBuffer(), { level: 3 })], { type: 'image/png' })
    } else {
      const encode = (q: number) => encodeImage(image, format, q)
      blob = maxKB ? await fit(encode, max) : await encode(quality)
    }
    const smaller = blob.size < file.size ? blob : file
    const note = smaller.size > max ? 'overTarget' : smaller === file ? 'alreadyOptimized' : undefined
    return { name: file.name, blob: smaller, note }
  })
export default process
