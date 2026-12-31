import { ToolError } from './types'

export type ImageFormat = 'png' | 'jpg' | 'webp' | 'avif'
const MAX_PIXELS = 100_000_000
export const checkSize = (w: number, h: number) => {
  if (w * h > MAX_PIXELS) throw new ToolError('too-large')
}
export const isHeic = async (file: File) => /ftyp(heic|heix|hevc|mif1|msf1|heim|heis)/.test(await file.slice(4, 12).text())

const text = async (blob: Blob) => String.fromCharCode(...new Uint8Array(await blob.arrayBuffer()))

/** Il browser e i nostri motori leggono solo il primo fotogramma: chi li usa deve rifiutare o avvisare. */
export async function isAnimated(file: File): Promise<boolean> {
  const head = await text(file.slice(0, 64))
  if (head.slice(8, 16) === 'WEBPVP8X') return (head.charCodeAt(20) & 2) !== 0
  if (head.slice(4, 12) === 'ftypavis') return true
  if (head.startsWith('GIF8')) {
    // un blocco di controllo per fotogramma
    const all = new TextDecoder('latin1').decode(await file.arrayBuffer())
    return (all.match(/\x21\xf9\x04[^]{4}\x00[\x21\x2c]/g)?.length ?? 0) > 1
  }
  if (head.startsWith('\x89PNG')) {
    // nei PNG animati il blocco acTL viene prima dei dati (IDAT)
    for (let at = 8; at < file.size; ) {
      const chunk = file.slice(at, at + 8)
      const type = (await text(chunk)).slice(4)
      if (type === 'acTL') return true
      if (type === 'IDAT' || chunk.size < 8) return false
      at += 12 + new DataView(await chunk.arrayBuffer()).getUint32(0)
    }
  }
  return false
}

/** Formato letto dal contenuto, non dal nome. */
export async function sniffImage(file: File): Promise<ImageFormat> {
  const head = await text(file.slice(0, 64))
  if (head.startsWith('\x89PNG')) return 'png'
  if (head.startsWith('\xff\xd8')) return 'jpg'
  if (head.slice(8, 12) === 'WEBP') return 'webp'
  if (/^ftypavi[fs]$/.test(head.slice(4, 12))) return 'avif'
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

// riusato: a ogni decode() libera la memoria del file precedente
let heif: any
async function decodeHeic(file: File): Promise<ImageData> {
  const { default: libheif } = await import('libheif-js/wasm-bundle')
  const bytes = new Uint8Array(await file.arrayBuffer())
  heif ??= new libheif.HeifDecoder()
  const images: any[] = heif.decode(bytes)
  try {
    const image = images.find((i) => i.is_primary()) ?? images[0]
    if (!image) throw new ToolError('unreadable')
    const width = image.get_width()
    const height = image.get_height()
    checkSize(width, height)
    const data = new ImageData(width, height, { colorSpace: isP3(bytes) ? 'display-p3' : 'srgb' })
    await new Promise<void>((resolve, reject) =>
      image.display(data, (ok: unknown) => (ok ? resolve() : reject(new ToolError('unreadable')))),
    )
    if (data.colorSpace === 'srgb') return data
    // il canvas è sRGB: scrivere e rileggere converte i colori
    const ctx = new OffscreenCanvas(width, height).getContext('2d')!
    ctx.putImageData(data, 0, 0)
    return ctx.getImageData(0, 0, width, height)
  } finally {
    for (const i of images) i.free()
  }
}

/** libheif restituisce i colori del file senza convertirli, e le foto iPhone sono in Display P3. */
function isP3(bytes: Uint8Array): boolean {
  // shortcut: cerca il nome del profilo nei primi 256 kB, dove stanno i metadati; leggere il profilo ICC se servono altri spazi colore
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 262_144))
  return head.includes([...'Display P3'].join('\0')) || head.includes('colrnclx\0\x0c')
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
