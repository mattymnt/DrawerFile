import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFRef, type PDFObject } from 'pdf-lib'

/** PDFium writes a new image for every page it replaces one on: identical images become one again. */
export async function mergeCopies(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  const first = new Map<string, PDFRef>()
  const copies = new Map<PDFRef, PDFRef>()
  for (const [ref, object] of doc.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream) || object.dict.get(PDFName.of('Subtype')) !== PDFName.of('Image')) continue
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', object.contents as Uint8Array<ArrayBuffer>))
    const key = `${object.dict.toString()} ${digest.join()}`
    const twin = first.get(key)
    if (twin) copies.set(ref, twin)
    else first.set(key, ref)
  }
  if (!copies.size) return bytes
  const repoint = (value: PDFObject) => {
    if (value instanceof PDFDict) {
      for (const [name, child] of value.entries()) {
        if (child instanceof PDFRef && copies.has(child)) value.set(name, copies.get(child)!)
        else repoint(child)
      }
    } else if (value instanceof PDFArray) value.asArray().forEach(repoint)
    else if (value instanceof PDFRawStream) repoint(value.dict)
  }
  for (const [, object] of doc.context.enumerateIndirectObjects()) repoint(object)
  for (const ref of copies.keys()) doc.context.delete(ref)
  return (await doc.save({ updateFieldAppearances: false })) as Uint8Array<ArrayBuffer>
}
