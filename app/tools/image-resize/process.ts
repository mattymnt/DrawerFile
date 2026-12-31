import { renameTo } from '../../core/download'
import { eachFile } from '../../core/each-file'
import { checkSize, decodeImage, encodeImage, isAnimated, isHeic, sniffImage } from '../../core/image'
import { ToolError, type ProcessFn } from '../../core/types'
import type { Options } from './Tool'

/** Misure di uscita. Con il formato pronto è il ritaglio più grande che sta nell'originale. */
export function fitSize(w: number, h: number, { mode, width, height, percent, ratio }: Options) {
  let scale = 1
  if (mode === 'percent') scale = percent > 0 ? percent / 100 : 1
  if (mode === 'pixels' && (width > 0 || height > 0)) scale = Math.min(width > 0 ? width / w : Infinity, height > 0 ? height / h : Infinity)
  if (mode === 'ratio') {
    const [a, b] = ratio.split(':').map(Number)
    const unit = Math.min(w / a, h / b)
    ;[w, h] = [a * unit, b * unit]
  }
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) }
}

const process: ProcessFn<Options> = (files, options, onProgress) =>
  eachFile(files, onProgress, async (file) => {
    const format = (await isHeic(file)) ? 'jpg' : await sniffImage(file)
    if (await isAnimated(file)) throw new ToolError('animated')
    const image = await decodeImage(file)
    const { width, height } = fitSize(image.width, image.height, options)
    checkSize(width, height)
    // il ritaglio serve solo al formato pronto: negli altri modi si usa tutta l'immagine
    const crop = options.mode === 'ratio' ? { width, height } : image
    const bitmap = await createImageBitmap(
      image,
      Math.floor((image.width - crop.width) / 2),
      Math.floor((image.height - crop.height) / 2),
      crop.width,
      crop.height,
      { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' },
    )
    const ctx = new OffscreenCanvas(width, height).getContext('2d')!
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
    return { name: renameTo(file.name, format), blob: await encodeImage(ctx.getImageData(0, 0, width, height), format, 90) }
  })
export default process
