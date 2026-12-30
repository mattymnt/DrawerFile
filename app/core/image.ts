import { ToolError } from './types'

export type ImageFormat = 'png' | 'jpg' | 'webp' | 'avif'
const MAX_PIXELS = 100_000_000
export const checkSize = (w: number, h: number) => {
  if (w * h > MAX_PIXELS) throw new ToolError('too-large')
}
export const isHeic = async (file: File) => /ftyp(heic|heix|hevc|mif1|msf1|heim|heis)/.test(await file.slice(4, 12).text())

/** Formato letto dal contenuto, non dal nome. Le animazioni si rifiutano: resterebbe un solo fotogramma. */
export async function sniffImage(file: File): Promise<ImageFormat> {
  const head = String.fromCharCode(...new Uint8Array(await file.slice(0, 64).arrayBuffer()))
  if (head.startsWith('\x89PNG')) return 'png'
  if (head.startsWith('\xff\xd8')) return 'jpg'
  if (head.slice(8, 12) === 'WEBP') {
    if (head.includes('ANIM')) throw new ToolError('unsupported')
    return 'webp'
  }
  if (head.slice(4, 12) === 'ftypavis') throw new ToolError('unsupported')
  if (head.slice(4, 12) === 'ftypavif') return 'avif'
  throw new ToolError('unreadable')
}

export async function decodeImage(file: File): Promise<ImageData> {
  if (await isHeic(file)) return decodeHeic(file)
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new ToolError('unreadable')
  })
  checkSize(bitmap.width, bitmap.height)
  const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
}

async function decodeHeic(file: File): Promise<ImageData> {
  const { default: libheif } = await import('libheif-js/wasm-bundle')
  const [image] = new libheif.HeifDecoder().decode(new Uint8Array(await file.arrayBuffer()))
  if (!image) throw new ToolError('unreadable')
  const width = image.get_width()
  const height = image.get_height()
  checkSize(width, height)
  const data = new ImageData(width, height)
  await new Promise<void>((resolve, reject) =>
    image.display(data, (ok: unknown) => (ok ? resolve() : reject(new ToolError('unreadable')))),
  )
  return data
}

export async function encodeImage(img: ImageData, format: ImageFormat, quality: number): Promise<Blob> {
  // jSquash per i formati che non tutti i browser sanno scrivere da soli
  if (format === 'avif') {
    const { encode } = await import('@jsquash/avif')
    return new Blob([await encode(img, { quality })], { type: 'image/avif' })
  }
  if (format === 'webp') {
    const { encode } = await import('@jsquash/webp')
    return new Blob([await encode(img, { quality })], { type: 'image/webp' })
  }
  const canvas = new OffscreenCanvas(img.width, img.height)
  const ctx = canvas.getContext('2d')!
  ctx.putImageData(img, 0, 0)
  if (format === 'jpg') {
    // JPG non ha trasparenza: sfondo bianco sotto, non nero
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, img.width, img.height)
  }
  return canvas.convertToBlob({ type: format === 'jpg' ? 'image/jpeg' : 'image/png', quality: quality / 100 })
}
