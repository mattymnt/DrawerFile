import * as ort from 'onnxruntime-web/wasm'
import { loadAsset } from '../../core/assets'
import { renameTo } from '../../core/download'
import { eachFile } from '../../core/each-file'
import { decodeImage, isAnimated } from '../../core/image'
import { ToolError, type ProcessFn } from '../../core/types'
import type { Options } from './Tool'

const SIZE = 320 // U²-Netp input
const MEAN = [0.485, 0.456, 0.406]
const STD = [0.229, 0.224, 0.225]
// below LOW is background, above HIGH subject: cuts halos and soft edges
const LOW = 0.4 * 255
const HIGH = 0.8 * 255

/** Same preparation as rembg: divided by the maximum, then normalized, one plane per color. */
async function toTensor(image: ImageData) {
  const bitmap = await createImageBitmap(image, { resizeWidth: SIZE, resizeHeight: SIZE, resizeQuality: 'high' })
  const ctx = new OffscreenCanvas(SIZE, SIZE).getContext('2d')!
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE)
  let max = 1
  for (let i = 0; i < data.length; i++) if (i % 4 !== 3 && data[i] > max) max = data[i]
  const input = new Float32Array(3 * SIZE * SIZE)
  for (let p = 0; p < SIZE * SIZE; p++) {
    for (let c = 0; c < 3; c++) input[c * SIZE * SIZE + p] = (data[p * 4 + c] / max - MEAN[c]) / STD[c]
  }
  return new ort.Tensor('float32', input, [1, 3, SIZE, SIZE])
}

/** The prediction becomes the alpha of a mask, stretched between its minimum and maximum. */
function toMask(prediction: Float32Array) {
  let min = Infinity
  let max = -Infinity
  for (const v of prediction) [min, max] = [Math.min(min, v), Math.max(max, v)]
  const mask = new ImageData(SIZE, SIZE)
  for (let p = 0; p < SIZE * SIZE; p++) mask.data[p * 4 + 3] = ((prediction[p] - min) / (max - min || 1)) * 255
  const canvas = new OffscreenCanvas(SIZE, SIZE)
  canvas.getContext('2d')!.putImageData(mask, 0, 0)
  return canvas
}

/** Mask at the photo's size, with sharper edges: must be done after upscaling. */
function sharpMask(small: OffscreenCanvas, width: number, height: number) {
  const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(small, 0, 0, width, height)
  const mask = ctx.getImageData(0, 0, width, height)
  // the array keeps the result between 0 and 255
  for (let i = 3; i < mask.data.length; i += 4) mask.data[i] = ((mask.data[i] - LOW) * 255) / (HIGH - LOW)
  ctx.putImageData(mask, 0, 0)
  return ctx.canvas
}

async function cutOut(session: ort.InferenceSession, image: ImageData, color: string): Promise<Blob> {
  const output = await session.run({ [session.inputNames[0]]: await toTensor(image) })
  const canvas = new OffscreenCanvas(image.width, image.height)
  const ctx = canvas.getContext('2d')!
  ctx.putImageData(image, 0, 0)
  // multiply by the mask: existing transparency stays
  ctx.globalCompositeOperation = 'destination-in'
  const mask = toMask(output[session.outputNames[0]].data as Float32Array)
  ctx.drawImage(sharpMask(mask, image.width, image.height), 0, 0)
  if (color) {
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = color
    ctx.fillRect(0, 0, image.width, image.height)
  }
  return canvas.convertToBlob({ type: 'image/png' })
}

const process: ProcessFn<Options> = async (files, { color }, onProgress) => {
  ort.env.wasm.wasmBinary = await loadAsset('ort-wasm', onProgress)
  // shortcut: a single thread; more threads need a separately served worker, to do if timing matters
  ort.env.wasm.numThreads = 1
  const session = await ort.InferenceSession.create(await loadAsset('u2netp', onProgress))
  return eachFile(files, onProgress, async (file) => {
    if (await isAnimated(file)) throw new ToolError('animated')
    return { name: renameTo(file.name, 'png'), blob: await cutOut(session, await decodeImage(file), color) }
  })
}
export default process
