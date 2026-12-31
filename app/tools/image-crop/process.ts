import { renameTo } from '../../core/download'
import { eachFile } from '../../core/each-file'
import { decodeImage, encodeImage, isAnimated, isHeic, sniffImage } from '../../core/image'
import { ToolError, type ProcessFn } from '../../core/types'
import { drawTurned, initialBox, toPixels } from './crop'
import type { Options } from './Tool'

const process: ProcessFn<Options> = (files, { turns, format, box }, onProgress) =>
  eachFile(files, onProgress, async (file) => {
    const type = (await isHeic(file)) ? 'jpg' : await sniffImage(file)
    if (await isAnimated(file)) throw new ToolError('animated')
    const image = await decodeImage(file)
    const bitmap = await createImageBitmap(image)
    const ctx = drawTurned(new OffscreenCanvas(1, 1), bitmap, image.width, image.height, turns)
    bitmap.close()
    const { width: W, height: H } = ctx.canvas
    const { x, y, width, height } = toPixels(box ?? initialBox(W, H, format), W, H)
    return { name: renameTo(file.name, type), blob: await encodeImage(ctx.getImageData(x, y, width, height), type, 90) }
  })
export default process
