// The new pictures are swapped in at object level: PDFium rewriting a page loses spot colors, soft masks and gradients.
import { PDFArray, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef } from 'pdf-lib'

const key = (name: string) => PDFName.of(name)
export const hash = async (bytes: Uint8Array) => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>)).join()

/** Gray and RGB only: CMYK, spot colors and palettes stay as they are. */
function safeColors(image: PDFRawStream) {
  const space = image.dict.lookup(key('ColorSpace'))
  if (space === key('DeviceRGB') || space === key('DeviceGray')) return true
  if (!(space instanceof PDFArray)) return false
  const family = space.lookup(0)
  if (family === key('CalRGB') || family === key('CalGray')) return true
  if (family !== key('ICCBased')) return false
  const channels = (space.lookup(1) as PDFRawStream).dict.lookup(key('N'))
  return channels instanceof PDFNumber && (channels.asNumber() === 1 || channels.asNumber() === 3)
}

export type Picture = { ref: PDFRef; image: PDFRawStream; hash: string; width: number; height: number }

/** The images of a file that can become JPG without changing how they look. */
export async function pictures(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  const all: { ref: PDFRef; image: PDFRawStream; hash: string }[] = []
  for (const [ref, image] of doc.context.enumerateIndirectObjects()) {
    if (!(image instanceof PDFRawStream) || image.dict.get(key('Subtype')) !== key('Image')) continue
    all.push({ ref, image, hash: await hash(image.contents) })
  }
  // the pixels are decoded once per content: the same bytes read in two ways are left alone
  const reading = (image: PDFRawStream) => `${image.dict.get(key('ColorSpace'))} ${image.dict.get(key('Decode'))}`
  const found: Picture[] = all
    .filter(({ image, hash }) =>
      !['SMask', 'Mask', 'ImageMask', 'SMaskInData'].some((name) => image.dict.has(key(name))) &&
      image.dict.lookup(key('BitsPerComponent'))?.toString() === '8' && safeColors(image) &&
      all.every((other) => other.hash !== hash || reading(other.image) === reading(image)))
    .map((picture) => ({
      ...picture,
      width: Number(picture.image.dict.lookup(key('Width'))?.toString()),
      height: Number(picture.image.dict.lookup(key('Height'))?.toString()),
    }))
  return { doc, found }
}

/** Same object, new data: everything that draws it, and every other key, stays. */
export function replace(doc: PDFDocument, { ref, image }: Picture, jpg: Uint8Array, size: { width: number; height: number }) {
  const dict = image.dict.clone(doc.context)
  for (const name of ['DecodeParms', 'Decode']) dict.delete(key(name))
  dict.set(key('Filter'), key('DCTDecode'))
  dict.set(key('ColorSpace'), key('DeviceRGB'))
  dict.set(key('Width'), PDFNumber.of(size.width))
  dict.set(key('Height'), PDFNumber.of(size.height))
  dict.set(key('Length'), PDFNumber.of(jpg.length))
  doc.context.assign(ref, PDFRawStream.of(dict, jpg))
}
