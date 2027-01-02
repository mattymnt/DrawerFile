import type { Style } from './edits'

const families = { sans: 'Arimo', serif: 'Tinos', mono: 'Cousine' }

export function fontFile({ family, bold, italic }: Style): string {
  const variant = (bold ? 'Bold' : '') + (italic ? 'Italic' : '')
  return `${families[family]}-${variant || 'Regular'}.ttf`
}

function table(view: DataView, name: string) {
  for (let i = 0; i < view.getUint16(4); i++) {
    const at = 12 + i * 16
    if (String.fromCharCode(...[0, 1, 2, 3].map((k) => view.getUint8(at + k))) === name) return view.getUint32(at + 8)
  }
  throw new Error(`Font without ${name}`)
}

/** Ascent and descent as fractions of the size, what CSS uses to place the baseline. */
export function metrics(font: Uint8Array) {
  const view = new DataView(font.buffer, font.byteOffset, font.byteLength)
  const em = view.getUint16(table(view, 'head') + 18)
  const hhea = table(view, 'hhea')
  return { ascent: view.getInt16(hhea + 4) / em, descent: -view.getInt16(hhea + 6) / em }
}

/** The letters of the text the font has no shape for, each once. Reads cmap formats 4 and 12. */
export function missingLetters(font: Uint8Array, text: string): string {
  const view = new DataView(font.buffer, font.byteOffset, font.byteLength)
  const cmap = table(view, 'cmap')
  const ranges: [number, number][] = []
  for (let i = 0; i < view.getUint16(cmap + 2); i++) {
    const at = cmap + view.getUint32(cmap + 8 + i * 8)
    const format = view.getUint16(at)
    if (format === 12) {
      for (let g = 0; g < view.getUint32(at + 12); g++) ranges.push([view.getUint32(at + 16 + g * 12), view.getUint32(at + 20 + g * 12)])
    } else if (format === 4) {
      const segments = view.getUint16(at + 6) / 2
      // shortcut: a segment counts as present as a whole; these fonts have no holes inside segments
      for (let s = 0; s < segments - 1; s++) ranges.push([view.getUint16(at + 16 + segments * 2 + s * 2), view.getUint16(at + 14 + s * 2)])
    }
  }
  const missing = [...text].filter((letter) => {
    const code = letter.codePointAt(0)!
    return code >= 32 && !ranges.some(([from, to]) => code >= from && code <= to)
  })
  return [...new Set(missing)].join('')
}

/** Width of a text at a size, from the font's own advances (cmap format 4 is enough for these fonts). */
export function widthOf(font: Uint8Array, text: string, size: number): number {
  const view = new DataView(font.buffer, font.byteOffset, font.byteLength)
  const em = view.getUint16(table(view, 'head') + 18)
  const metricsCount = view.getUint16(table(view, 'hhea') + 34)
  const hmtx = table(view, 'hmtx')
  const cmap = table(view, 'cmap')
  let at = 0
  for (let i = 0; i < view.getUint16(cmap + 2); i++) {
    const found = cmap + view.getUint32(cmap + 8 + i * 8)
    if (view.getUint16(found) === 4) at = found
  }
  const n = view.getUint16(at + 6) / 2
  const glyph = (code: number) => {
    for (let s = 0; s < n; s++) {
      if (code > view.getUint16(at + 14 + s * 2)) continue
      const start = view.getUint16(at + 16 + n * 2 + s * 2)
      if (code < start) return 0
      const delta = view.getUint16(at + 16 + n * 4 + s * 2)
      const where = at + 16 + n * 6 + s * 2
      const offset = view.getUint16(where)
      if (!offset) return (code + delta) & 0xffff
      const id = view.getUint16(where + offset + (code - start) * 2)
      return id && (id + delta) & 0xffff
    }
    return 0
  }
  let units = 0
  for (const letter of text) units += view.getUint16(hmtx + 4 * Math.min(glyph(letter.codePointAt(0)!), metricsCount - 1))
  return (units / em) * size
}
