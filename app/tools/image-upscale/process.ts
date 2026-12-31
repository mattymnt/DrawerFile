import type * as Ort from 'onnxruntime-web'
import { loadAsset } from '../../core/assets'
import { renameTo } from '../../core/download'
import { eachFile } from '../../core/each-file'
import { checkSize, decodeImage, isAnimated, sniffImage } from '../../core/image'
import { ToolError, type ProcessFn } from '../../core/types'
import { useGpu } from './engine'
import { tiles } from './tiles'
import type { Options } from './Tool'

const MODEL_SCALE = 4

/** Ingrandisce a riquadri. Il modello fa sempre 4x: per il 2x si fa la media di 2×2 pixel. */
async function upscale(ort: typeof Ort, session: Ort.InferenceSession, image: ImageData, scale: number, onTile: (ratio: number) => void) {
  const { width, height, data } = image
  const canvas = new OffscreenCanvas(width * scale, height * scale)
  const ctx = canvas.getContext('2d')!
  const step = MODEL_SCALE / scale
  const list = tiles(width, height)
  for (const [n, t] of list.entries()) {
    const area = t.w * t.h
    const input = new Float32Array(3 * area)
    for (let y = 0; y < t.h; y++) {
      for (let x = 0; x < t.w; x++) {
        const from = ((t.y + y) * width + t.x + x) * 4
        for (let c = 0; c < 3; c++) input[c * area + y * t.w + x] = data[from + c] / 255
      }
    }
    const output = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, t.h, t.w]) })
    const pixels = output[session.outputNames[0]].data as Float32Array
    const outWidth = t.w * MODEL_SCALE
    const plane = outWidth * t.h * MODEL_SCALE
    const part = new ImageData(t.cw * scale, t.ch * scale)
    for (let y = 0; y < part.height; y++) {
      for (let x = 0; x < part.width; x++) {
        const from = ((t.cy - t.y) * MODEL_SCALE + y * step) * outWidth + (t.cx - t.x) * MODEL_SCALE + x * step
        const to = (y * part.width + x) * 4
        for (let c = 0; c < 3; c++) {
          let sum = 0
          for (let dy = 0; dy < step; dy++) for (let dx = 0; dx < step; dx++) sum += pixels[c * plane + from + dy * outWidth + dx]
          part.data[to + c] = (sum / (step * step)) * 255 // l'array tiene il risultato tra 0 e 255
        }
        part.data[to + 3] = 255
      }
    }
    ctx.putImageData(part, t.cx * scale, t.cy * scale)
    onTile((n + 1) / list.length)
  }
  return canvas
}

/** La trasparenza non passa dal modello: si ingrandisce a parte e si rimette.
 *  shortcut: sotto i pixel trasparenti il colore è nero e può scurire di poco i bordi; riempirlo coi colori vicini se si nota. */
function restoreAlpha(canvas: OffscreenCanvas, image: ImageData) {
  const source = new OffscreenCanvas(image.width, image.height)
  source.getContext('2d')!.putImageData(image, 0, 0)
  const ctx = canvas.getContext('2d')!
  ctx.globalCompositeOperation = 'destination-in'
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
}

const hasAlpha = ({ data }: ImageData) => {
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true
  return false
}

const process: ProcessFn<Options> = async (files, { scale }, onProgress) => {
  const ort = (useGpu ? await import('onnxruntime-web/webgpu') : await import('onnxruntime-web/wasm')) as typeof Ort
  ort.env.wasm.wasmBinary = await loadAsset(useGpu ? 'ort-webgpu' : 'ort-wasm', onProgress)
  // shortcut: un solo thread, come in Rimuovi sfondo
  ort.env.wasm.numThreads = 1
  const session = await ort.InferenceSession.create(await loadAsset('upscale', onProgress), {
    executionProviders: useGpu ? ['webgpu', 'wasm'] : ['wasm'],
  })
  let done = 0
  return eachFile(files, onProgress, async (file) => {
    const before = done++
    if (await isAnimated(file)) throw new ToolError('animated')
    const image = await decodeImage(file)
    checkSize(image.width * scale, image.height * scale) // prima di iniziare a calcolare
    const canvas = await upscale(ort, session, image, scale, (ratio) =>
      onProgress({ stage: 'processing', ratio: (before + ratio) / files.length }))
    const transparent = hasAlpha(image)
    if (transparent) restoreAlpha(canvas, image)
    // PNG se serve (trasparenza o PNG di partenza): in 4x una foto in PNG peserebbe troppo
    const png = transparent || (await sniffImage(file).catch(() => '')) === 'png'
    const blob = await canvas.convertToBlob(png ? { type: 'image/png' } : { type: 'image/jpeg', quality: 0.92 })
    return { name: renameTo(file.name, png ? 'png' : 'jpg'), blob }
  })
}
export default process
