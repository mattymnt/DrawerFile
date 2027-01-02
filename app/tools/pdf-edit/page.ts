// What is done to the original pages, always by adding around what is there.
import { concatTransformationMatrix, decodePDFRawStream, drawObject, PDFArray, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFStream, popGraphicsState, pushGraphicsState, type PDFDocument, type PDFPage } from 'pdf-lib'

/** How many graphics states a content leaves open, and how many it closes without having opened. */
export function depth(s: Uint8Array) {
  let now = 0
  let lowest = 0
  const space = (c: number) => c <= 32
  const delimiter = (c: number) => '()<>[]{}/%'.includes(String.fromCharCode(c))
  for (let i = 0; i < s.length; ) {
    const c = s[i]
    if (c === 37) while (i < s.length && s[i] !== 10 && s[i] !== 13) i++ // comment
    else if (c === 40) {
      let open = 0
      do {
        if (s[i] === 92) i++
        else if (s[i] === 40) open++
        else if (s[i] === 41) open--
        i++
      } while (open && i < s.length)
    } else if (c === 47) for (i++; i < s.length && !space(s[i]) && !delimiter(s[i]); ) i++ // name
    else if (c === 60 && s[i + 1] !== 60) for (; i < s.length && s[i++] !== 62; ); // hex string
    else if (space(c) || delimiter(c)) i++
    else {
      const from = i
      while (i < s.length && !space(s[i]) && !delimiter(s[i])) i++
      const word = String.fromCharCode(...s.subarray(from, Math.min(i, from + 3)))
      if (word === 'q') now++
      else if (word === 'Q') lowest = Math.min(lowest, --now)
      else if (word === 'ID') {
        // inline image: binary until " EI"
        for (i++; i < s.length && !(space(s[i]) && s[i + 1] === 69 && s[i + 2] === 73 && (i + 3 >= s.length || space(s[i + 3]))); ) i++
        i += 3
      }
    }
  }
  return { left: now - lowest, extra: -lowest }
}

/** pdf-lib wraps the old content once: pages that leave more open, or close too much, need more. */
export function balance(doc: PDFDocument, page: PDFPage) {
  const contents = page.node.Contents()
  if (!contents) return
  const streams = contents instanceof PDFArray ? contents.asArray().map((ref) => doc.context.lookup(ref) as PDFStream) : [contents]
  let parts: Uint8Array[]
  try {
    parts = streams.map((s) => (s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : (s as any).getUnencodedContents()))
  } catch {
    return // a filter pdf-lib doesn't know: left as it is
  }
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length + 1, 0)).fill(10)
  parts.reduce((at, p) => (all.set(p, at), at + p.length + 1), 0)
  const { left, extra } = depth(all)
  if (!left && !extra) return
  const add = (text: string) => doc.context.register(doc.context.stream(text))
  page.node.wrapContentStreams(add('q\n'.repeat(1 + extra)), add('\nQ'.repeat(1 + left)))
}

const HIDDEN = 2 | 32

/** Draws the chosen widgets into the page as they look, and removes them as fields. */
export function bake(doc: PDFDocument, page: PDFPage, chosen: (widget: PDFDict) => boolean): PDFDict[] {
  const annots = page.node.Annots()
  const taken: PDFDict[] = []
  if (!annots) return taken
  for (let i = annots.size() - 1; i >= 0; i--) {
    const widget = annots.lookup(i)
    if (!(widget instanceof PDFDict) || widget.get(PDFName.of('Subtype')) !== PDFName.of('Widget') || !chosen(widget)) continue
    annots.remove(i)
    taken.unshift(widget)
    const flags = widget.lookup(PDFName.of('F'))
    if (flags instanceof PDFNumber && flags.asNumber() & HIDDEN) continue
    const ap = widget.lookup(PDFName.of('AP'))
    if (!(ap instanceof PDFDict)) continue
    let ref = ap.get(PDFName.of('N'))
    let look = ap.lookup(PDFName.of('N'))
    if (look instanceof PDFDict) {
      const state = widget.lookup(PDFName.of('AS'))
      if (!(state instanceof PDFName)) continue
      ref = look.get(state)
      look = look.lookup(state)
    }
    if (!(look instanceof PDFStream) || !ref) continue
    const numbers = (value: unknown) => (value instanceof PDFArray ? value.asArray().map((n) => Number(String(n))) : undefined)
    const rect = numbers(widget.lookup(PDFName.of('Rect')))
    const box = numbers(look.dict.lookup(PDFName.of('BBox')))
    if (!rect || !box) continue
    const [a, b, c, d, e, f] = numbers(look.dict.lookup(PDFName.of('Matrix'))) ?? [1, 0, 0, 1, 0, 0]
    const corners = [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]].map(([x, y]) => [a * x + c * y + e, b * x + d * y + f])
    const xs = corners.map((p) => p[0])
    const ys = corners.map((p) => p[1])
    const sx = Math.abs(rect[2] - rect[0]) / (Math.max(...xs) - Math.min(...xs) || 1)
    const sy = Math.abs(rect[3] - rect[1]) / (Math.max(...ys) - Math.min(...ys) || 1)
    look.dict.set(PDFName.of('Type'), PDFName.of('XObject'))
    look.dict.set(PDFName.of('Subtype'), PDFName.of('Form'))
    const name = page.node.newXObject('Field', ref as any)
    page.pushOperators(
      pushGraphicsState(),
      concatTransformationMatrix(sx, 0, 0, sy, Math.min(rect[0], rect[2]) - Math.min(...xs) * sx, Math.min(rect[1], rect[3]) - Math.min(...ys) * sy),
      drawObject(name),
      popGraphicsState(),
    )
  }
  return taken
}
